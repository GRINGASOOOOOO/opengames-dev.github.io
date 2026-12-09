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

## Football Cards (2026-12-02)

Scope: a new game (Football Cards, D14), its homepage card and source links,
the asset token bumped to `?v=2026-12-02` on every page (root `style.css`
changed for the preview colour), and the test suites extended to seven games.
No shared runtime file changed.

Environment: Linux; Node 22.23; Playwright 1.63 with its Chromium 158 (headless).
Firefox was not installed, so every browser suite ran with `SKIP_FIREFOX=1`.
Served by `python3 -m http.server` on port 8093 (`TEST_URL=http://127.0.0.1:8093/`).

Passed:

- `node --test tests/logic.test.cjs`: 22 tests (6 new). Card data: unique ids,
  valid positions, eras, nations, ratings, stats, and kits for all 1,180 cards;
  every album set has at least 10 players. Packs: era and nation filters,
  sizes, no repeated card within a pack, best card last, Premium and Legend
  guarantees, Legend packs refused for pools without Legends, and rarity
  frequencies in order. Chemistry: a classic Netherlands ’70s side scores at
  least 28 of 33, an outfield player in goal gets none, unrelated stars get
  almost none. Best XI fills natural positions in all four formations without
  repeating a person; starter XIs are all common and in position. Matches:
  300-match series always end at 90 with goals matching events; even sides
  average 1–2 goals and a side 6 OVR stronger wins over 60%; Attack produces
  more goals than Defend. Offers, classic opponents, and rewards scale as
  documented.
- `tests/browser.cjs` (Chromium): all seven games at 1280×900, 390×844, 320×568,
  844×390 with no horizontal overflow, one asset token on every page, the
  homepage's seven cards, and Football Cards' board at 0.72 (portrait) or 1.32
  (landscape). Start to finish: a fresh club with 1,000 coins and a full XI;
  a Brazil ’70s pack whose cards all come from that set; keyboard reveal
  (Enter) and Reveal all; card detail closed with Escape; Best XI, the picker,
  a slot swap, and a formation change; album progress for the opened set;
  a match whose clock runs, freezes while paused, restarts from 0′ with R,
  takes Attack and 2× speed, and ends with a result, coins, and a recorded
  game; Skip; a difficulty change that abandons a live match; persistence
  across a reload; a malformed save replaced by a new club; and Reset club
  needing a second tap. Direct `file://` play. No console or page errors.
- `tests/input-browser.cjs` (Chromium, touch, DPR 2): taps open a squad slot's
  picker, close it, open a pack, and flip a card. All seven games, including a
  pack and a skipped match in Football Cards, work when storage, audio, and
  gamepad APIs throw.
- `tests/focus-browser.cjs` (Chromium): all seven games at all seven viewports,
  normal and native fullscreen, with no page scroll, clipped board, or controls
  over the board; settings reachable; Escape and the fullscreen fallback.
- A separate check found no overlapping squad slots for all four formations at
  the seven layout sizes; 320×568 and 568×320 scroll the squad view by about
  30 and 75px.
- Visual inspection of screenshots at 390×844, 320×568, 844×390, and 1440×900:
  packs, a pack opening and the Legend reveal, squad, picker, album, set,
  card detail, match list, live match, and result; the homepage card. This
  found and fixed a squad slot that jumped away under the pointer when pressed
  (the shared `button:active` transform replaced its centring transform),
  overlapping slots on short landscape boards, and a clipped opponent name.
- Match length measured with a fake clock: 83–119 s at 1× before tuning,
  91–105 s after.

Payload, uncompressed and including shared runtime files: Football Cards
172 KB (52 KB gzipped), of which the player list is 43 KB. This is above the
other games (37–49 KB) and within D10's 500 KB target. All homepage and game
runtime files total 288 KB.

Not verified: Firefox and Safari; physical phones, tablets, and touchscreens;
audible sound; a human playtest of pack economy, opponent difficulty, and
match feel over many sessions; screen-reader output beyond the accessible
names and announcements the tests read. Player clubs and ratings were written
from general football knowledge and have not been checked against a source.

### Football Cards card and squad redesign (2026-12-02, later)

Scope: new card faces, pack backs, squad tokens and pitch, picker rows, stat
bars, missing-card ghosts, pointer tilt, and the homepage preview. Rules and
data are unchanged. The asset token stays `?v=2026-12-02`, since the earlier
change has not been released.

Passed (same environment as above, Chromium only):

- `node --test tests/logic.test.cjs`: 22 tests.
- `tests/browser.cjs`, three consecutive runs. The match-length check now runs
  at 4×: at 2× with Attack mentality, two of five runs went past the one-minute
  budget, which was a test timing assumption, not a game fault.
- `tests/input-browser.cjs` and `tests/focus-browser.cjs` (all seven viewports).
- No overlapping squad slots for all four formations at the seven layout sizes.
- Screenshots at 390×844, 320×568, 844×390, and 1440×900 of the squad (Legend,
  Epic, and Common players, an empty slot, out-of-position players), picker,
  album sets with missing cards, card detail, pack backs, an opened Premium
  pack, and the homepage card.

Payload: Football Cards is now 183 KB uncompressed including shared files
(was 172 KB).

Not verified: the tilt effect with a real mouse (only rendered states were
inspected), Firefox, Safari, and physical devices.

### Football Cards crafting, evolution, and save upgrades (2026-12-02, later)

Scope: save version 2 with in-place upgrade from version 1, `savedAt`, the
saved/remote-save events, essence, the Lab tab (evolve, craft, dissolve),
match XP and essence, crafting from album gaps, and evolved card looks.

Passed (Chromium only, as above):

- `node --test tests/logic.test.cjs`: 24 tests (2 new: evolution levels,
  rarity crossing, costs and essence ordering; match XP against 40 simulated
  matches).
- `tests/browser.cjs`, twice in a row. New checks: a version 1 save keeps its
  coins, cards, and record and gains empty essence/XP/evolution fields; a
  player with 3 XP evolves for 30 essence and is labelled level 1 of 3; a
  missing Brazil ’70s card is crafted for 60; a dissolve needs two taps and
  pays 100 for an Epic; a skipped match pays essence and gives every starter
  XP; an older remote copy is ignored and a newer one replaces the club.
- `tests/input-browser.cjs`, `tests/focus-browser.cjs` (all seven viewports,
  now with five tabs), and the squad overlap check.
- Screenshots at 390×844, 320×568, and 1440×900 of the Lab's three modes, the
  evolution panel, a crafted card, album gaps with prices, evolved cards in the
  squad, and a result with essence. They showed Lab rows overflowing on a
  320px-wide phone and filled and empty stars looking alike; both were fixed.

- The hosted claude.ai copy's sync bridge (not in this repository) against a
  fake viewer store: a newer stored club replaces an empty local one, later
  play is written back, and an empty store receives the local club. After
  publishing, the page's private per-viewer document was present in the store.

Not verified: syncing between two real devices, Firefox, Safari, and physical
devices.

### Football Cards career versions and career evolution (2026-12-02, later)

Scope: 163 new career versions (1,343 cards; 153 players with more than one),
an optional year per card, club-suffixed ids for same-era versions, career
evolution replacing +1 levels, save version 3 with a refund for levels bought
under version 2, squad and Lab evolve markers, and the career path in card
details.

Passed (Chromium only):

- `node --test tests/logic.test.cjs`: 24 tests. The evolution test now checks
  Santos → Barcelona → PSG Neymar ordering and ids, an 8 XP / 300 essence
  evolution, Barcelona as Neymar's peak, Sporting → Manchester United → Real
  Madrid for Cristiano Ronaldo, a lower version being skipped (Ajax → Arsenal
  Bergkamp), and for every evolvable card: same person, later or equal year,
  higher rating. Every card's year falls inside its era.
- `tests/browser.cjs`, twice in a row: a version 2 save with two Common levels
  gets 90 essence back; Santos Neymar with 9 XP shows as ready in the squad,
  evolves into Barcelona Neymar in the same XI slot with 1 XP carried over,
  and the detail shows “Evolved from Santos Neymar · 84” and a three-step
  career. Crafting, dissolving, match XP, and remote restore as before.
- `tests/input-browser.cjs` and the squad overlap check.
- Screenshots at 390×844 of the squad marker, the Lab list, the career path
  before and after evolving.

Partly run: `tests/focus-browser.cjs` passed at 1440×900, 768×1024, 800×600,
and 390×844, then stalled at 320×568 waiting for a fullscreen change and was
stopped. (This section first said the suite passed; that was wrong. The
cause was found and fixed in the next section.)

Not verified: the accuracy of every added club and year against a source,
Firefox, Safari, and physical devices.

### Football Cards: more players (2026-12-02, later)

Scope: 1,182 new cards (1,343 to 2,525, about 1,760 players), eleven new
World nations with flags (Russia, Iceland, Greece, Mali, Guinea, Togo, South
Africa, Iran, Saudi Arabia, China, Costa Rica), 47 new club kits, and new
career versions for existing players (516 players now have more than one
version, up from 153; 509 cards can evolve, up from 163). Also: an optional
position and scale for the `plus` flag drawing (Greece's cross), a smaller
name size for names over 18 characters, and a shorter settings hint. The
asset token stays `?v=2026-12-02`, since today's changes are not released yet.

Passed (Chromium only):

- A merge check: no repeated ids, every existing card keeps its id and data,
  every year falls inside its era, every position is valid, and every club
  has its own kit. 130 drafted versions that were already in the game were
  dropped. Careers were reviewed for order; drafts that would have listed a
  later club before an earlier one were re-dated or dropped. 12 existing
  cards gain an evolution, and Flamengo Vinícius Jr. now evolves into a 2019
  Real Madrid version before the ’20s one.
- `node --test tests/logic.test.cjs`: 24 tests. The data test also checks
  that every club has its own kit and that there are more than 2,400 cards;
  the career test expects Neymar's five versions (Santos, Barcelona, PSG,
  Al-Hilal, Santos) and more than 450 evolvable cards.
- `tests/browser.cjs` with `SKIP_FIREFOX=1`: the Neymar career path in card
  details now has five steps; the other Football Cards checks are unchanged.
- `tests/input-browser.cjs`.
- `tests/focus-browser.cjs`: all seven games at all seven viewports, plus
  settings, Escape, and the mobile fullscreen fallback.
- Every one of the 2,525 card names fits its card at 320×568 with no
  ellipsis (every album set opened with every card owned). The World ’00s
  set (130 cards) opens in about 0.35 s. Screenshots of that set at 390×844
  and 1440×900, and of the new flags.
- The playable page was rebuilt and republished. A local copy opened a pack
  with no console errors, and the fake-store sync check passed.

Found and fixed: the longer settings hint from the career update made the
settings panel at 320×568 tall enough to cover its own toggle, so tapping the
toggle could not close it, and `tests/focus-browser.cjs` stalled there. The
hint is shorter now and the panel no longer covers the toggle.

Not verified: the clubs and years are from general knowledge, not checked
against a source (the 2025 transfers are the likeliest to be out of date);
Firefox, Safari, and physical devices.

### Football Cards: cups, penalties, special events, and a new match look (2026-12-02, later)

Scope: the Match tab became Play (Friendlies, Cups, Events); four cups with
group tables, semi-finals, a final, prizes, and a trophy cabinet; interactive
penalty shootouts; six special events with 48 boosted event cards in their
own finishes, objectives, challenge matches, and event packs; an Events row
in the album; save version 4 (cup in progress, trophies, event progress); a
floodlit stadium match view with kit colours, ball trail, confetti, score
bug, goal timeline, and a full-time report under a compact result bar; and
fixture cards for friendlies. The asset token stays `?v=2026-12-02`, since
today's changes are not released yet.

Passed (Chromium only):

- `node --test tests/logic.test.cjs`: 27 tests. New ones check penalties (a
  wrong guess scores over 90% of the time, a right side guess under 60%, a
  keeper staying put stops most centre kicks; 300 shootouts all end with a
  winner, alternate home first, and convert 70–86%; a scripted 3–0 ends after
  six kicks), cups (every cup draws eight different sides with eleven
  different people each; each group plays all twelve pairings; a club that
  wins everything plays five matches and is champion after fifteen results;
  a club that loses its group sees the rest played and another champion;
  table ties fall to goal difference then goals), and events (six events of
  eight cards; boost and id rules; same person as the base card; no evolution;
  no player in two events except Wonderkids; never in `cards`; objectives
  count once and from matches, evolutions, cups, and sets; the challenge side
  contains event cards; match summaries count hat-tricks correctly).
- While writing the cup tests, the Challenge Cup could draw the same Select or
  All-Star side twice. It now draws seven different ones.
- `tests/browser.cjs` with `SKIP_FIREFOX=1`: the tab is labelled Play; a cup
  costs its entry fee, a group match plays the whole round and shows “Next:
  Group 2”, the report, and the result bar; a semi-final forced to 1–1 goes to
  penalties (shoot controls, “Pens 0–0”, aim then dive prompts, Auto) and
  records the penalty score; withdrawing needs two taps; the events list, an
  event's objectives, a disabled challenge, an event pack (one event card,
  1,200 coins, back to the event), a won challenge (headline card, event
  marked won), the event album page, and that event cards offer no dissolve
  or evolve. A version 1 save now upgrades to version 4. All other checks as
  before.
- `tests/input-browser.cjs`.
- `tests/focus-browser.cjs`: all seven games at all seven viewports, plus
  settings, Escape, and the mobile fullscreen fallback (run before and after
  the final help-text change). The settings panel at 320×568 still does not
  cover its toggle.
- Scripted play-through at 390×844, 1440×900, 320×568, 568×320, and 844×390
  with no console errors: friendlies, the cups list, entering a cup, a live
  cup match, the report, an objective reward reveal, a semi-final shootout
  with kicks and Auto, the cup after the shootout, the events list, an event
  page, the album's event page, and an event card's details; screenshots of
  each were reviewed. At 320×568 the score bug drops the “You” label and the
  result text is limited to two lines so the report's score stays visible.

Not verified: how the new balance feels over many real sessions (cup prizes,
event objective pace, shootout odds are tuned by reasoning and simulation, not
play-testing); Firefox, Safari, and physical devices.

### Football Cards: 25 events, team packs, event packs, and ratings up to 110 (2026-12-03)

Scope: 19 new events (25 in all, 200 event cards) with objectives built from
shared kinds (assists, goals by position or nation, comebacks, late winners,
wins over stronger sides, players per nation, club, or era, cup wins and
finals); team packs for the 59 clubs with at least twelve cards; event packs
in the Packs tab and the Events screen (1,500 coins, three cards); event
cards in ordinary packs (3% / 10% / 25%); a maximum rating of 110 with a
new Mythic rarity; a Dream XI and event cards in opponents for clubs above
90; a shared card design with four finishes for the new events. The asset
token stays `?v=2026-12-02`, since these changes are not released yet.

Passed (Chromium only):

- `node --test tests/logic.test.cjs`: 29 tests. Updated or new checks: 25
  events of eight cards; ratings and stats never above 110; 200 event cards;
  Hall of Fame reaches 110; every card of 100 or more is Mythic and no base
  card is; every one of the 48 event card ids from before still exists, and
  Derby Day and Golden Boot keep their players; team packs hold only that
  club in every tier; event cards appear in about 3% of Standard and 25% of
  Legend packs, match the pack's era and nation, and never replace the
  guaranteed card or include a headline card; an event pack gives the one
  missing card plus two Rare or better; a club rated 100 meets a Dream XI of
  95 or more and event cards in other sides, while a club rated 80 meets
  none; a scripted match counts a comeback, a late winner, an assist, goals
  by position and nation, and completes the matching objectives.
- While testing, two bugs were found and fixed before release: an event card
  could replace a Legend pack's guaranteed Legend, and objectives fed an
  older summary without the new fields threw an error.
- `tests/browser.cjs` with `SKIP_FIREFOX=1`: 25 event tiles; the event pack
  from the Events screen now costs 1,500 and shows three cards with one
  Golden Boot card; a Real Madrid ’00s team pack opens five cards, all Real
  Madrid ’00s; the Events source lists 25 event packs, and a Kings of the Era
  pack holds one Kings card and returns to the event packs. All other checks
  as before.
- `tests/focus-browser.cjs` (all seven games at all seven viewports) and
  `tests/input-browser.cjs`. The last CSS change (long fixture names wrap on
  boards under 300px wide) came after these runs.
- Scripted play-through at 390×844, 320×568, and 568×320 with no console
  errors: a Barcelona team pack (Legend), a Kings of the Era event pack, the
  squad with Mythic players (110, 102), the grouped events list, an event
  page, the album's 25 event cells, the Hall of Fame and Kings album pages, a
  Mythic card's details, and friendlies for a club rated 94 to 96 (including
  a Dream XI rated 96). Screenshots reviewed.

Not verified: whether 110-rated cards make matches too easy over real play
(simulation only), Firefox, Safari, and physical devices.

### Football Cards: named squads (2026-12-03, later)

Scope: up to twelve named squads (name, formation, XI) with a Squads sheet to
create (copy the XI or start empty), switch, rename, and delete; the active
squad's name on the Squad tab, fixtures, score bug, and report; squad players
kept from dissolving; evolutions updating every squad; save version 5. The
asset token stays `?v=2026-12-02`, since these changes are not released yet.

Passed (Chromium only):

- `tests/browser.cjs` with `SKIP_FIREFOX=1`: a version 1 save upgrades to
  version 5 with one squad, “My XI”; a typed name with extra spaces becomes
  “Dream Team” and copies the XI; an empty squad blocks Play until it has 11
  players; a player in another squad is not offered for dissolving; rename
  with Enter, Escape cancels a rename; delete needs a second tap and moves
  the active squad to its neighbour; switching squads changes the XI; the
  score bug shows the squad's name; squads survive a reload. All other
  checks as before. A version 5 save whose saved XI was edited directly
  (as an older test does) is read as the active squad's lineup.
- `tests/focus-browser.cjs` (all seven games at all seven viewports) and
  `tests/input-browser.cjs`, run after the last layout change except the
  Squads sheet's narrow-width fix below.
- The squad slot check at seven viewports: no overlapping or clipped slots.
  The new squad row adds internal scrolling on the Squad tab at 320×568
  (81px, was 29px) and 568×320 (143px, was 91px); at 844×390 formations now
  sit two by two in the side column, so it no longer scrolls (was 5px).
- At 320×568 the Squads sheet had a row and the rename field a little wider
  than the board; fixed, and measured with no horizontal overflow.
- Scripted play-through at 390×844, 320×568, 568×320, and 1440×900 with no
  console errors; screenshots reviewed. A name with markup is shown as plain
  text. The hosted page sends version 5 saves with the squads.

Not verified: Firefox, Safari, and physical devices.

### Football Cards: higher ratings on more cards (2026-12-03, later)

Scope: twelve cards per event (300 event cards), higher event boosts with a
floor so each event's best card reaches 101, stable ids and headline cards,
opponent targets up to 106 (friendlies and cups) and 108 (challenges), and the
events intro text. The asset token stays `?v=2026-12-02` (not released yet).

Passed (Chromium only):

- `node --test tests/logic.test.cjs`: 29 tests. Updated checks: twelve cards
  per event; every headline at 101 or more and no card above its headline;
  300 event cards, more than 150 Mythic, all rated 90 or more; ratings and
  stats never above 110; every earlier Derby Day card id still exists; the
  Wonderkids headline is still Monaco Mbappé; an event pack gives the one
  missing card out of eleven. A one-off comparison with the previous commit
  found all 200 earlier event card ids and all 25 headline cards unchanged.
- `tests/browser.cjs` with `SKIP_FIREFOX=1` (the event album page now reads
  “2 of 12”), run before the events intro text changed.
- The Engine Room album page at 390×844 and 320×568: no clipped ratings,
  stats, or names with three-digit stats; screenshot reviewed. The hosted
  page's checks passed.

Not run again: `tests/focus-browser.cjs` and `tests/input-browser.cjs`, since
no layout or input code changed. Not verified: whether so many 100+ cards make
matches too easy over real play; Firefox, Safari, and physical devices.

### Football Cards: 50 events (2026-12-03, later)

Changed: 25 more events (clubs, eras, regions, Number 10s, and play styles)
picked in a second wave; club, era, region, and many-nations objectives;
match summaries count players per club; the Packs tab's event chooser picks a
group, then an event; chip rows keep their scroll and the chosen chip in
view; album event cells follow the group order; three new card finishes.
The asset token stays `?v=2026-12-02` (not released yet).

Passed (Chromium only):

- `node --test tests/logic.test.cjs`: 29 tests. New checks: 50 events in six
  groups with unique ids; 600 event cards, more than 300 Mythic; the first
  wave's later cards (Golden Boot's last four, One-Club Heroes' last two)
  keep their ids; club, era, region, Number 10s, and Speed Demons events
  hold the right players; club, era, region, and six-nation objectives
  count only wins that meet them; every starter counts for a club in a
  match summary. A one-off comparison with the previous commit found all
  300 earlier event card ids, ratings, boosts, and headlines unchanged.
- `tests/browser.cjs` with `SKIP_FIREFOX=1`: 50 event tiles under six
  headings; the event chooser shows six groups, two Legends events, nine
  Clubs events, opens a group on its first event, and keeps the chosen
  event chip in view.
- `tests/focus-browser.cjs` (all seven viewports) and
  `tests/input-browser.cjs`.
- Screenshots reviewed: all 25 new card designs, the Clubs event list and an
  event page at 390×844 and 1280×900, the grouped event chooser and album
  events at 390×844.

Not verified: Firefox, Safari, and physical devices; balance of the new
objectives over real play.

### Football Cards: max rating 120 and five more events (2026-12-05)

Changed: ratings up to 120 with a Galactic rarity (110+); Hall of Fame +23
and Kings of the Era +17; five third-wave events (World Cup Warriors,
Champions of Europe, Heroes of the Brasileirão, Italian Chefs, Stars Beyond
the Top 5) that may reuse earlier players; a Leagues & Cups group; 3,000-coin
packs for the top tier; opponents aim up to 116 (118 for challenges), and a
challenge side fields its headline plus only the event cards near its
target; a tighter stat row for three-digit stats; a gingham finish.
The asset token stays `?v=2026-12-02` (not released yet).

Passed (Chromium only):

- `node --test tests/logic.test.cjs`: 29 tests. New checks: 55 events in seven
  groups; 660 event cards, at least 70 Galactic, every card from 110 up
  Galactic and from 100 to 109 Mythic; Pelé, Maradona, and Messi reach 120
  in Hall of Fame; every third-wave headline is 120 and its packs cost
  3,000; every World Cup winner in the list has a card, Pelé's is his 1960s
  Santos card, Zoff's is from the nearest decade, Zico is not a winner; the
  Europe, Brasileirão, Italian Chefs, and beyond-the-top-5 events hold the
  right cards; no player is in two third-wave events; the third wave may
  reuse a player (Pelé); the new objectives count only wins that meet them;
  a match summary counts nine World Cup winners, one European champion,
  and ten beyond-top-5 players in a sample Brazil XI; a Galactic event's
  challenge side fields its headline and stays between 100 and 106 for a
  club of 100; a club of 115 meets sides of 110 or more. A one-off
  comparison with the previous commit found all 600 earlier event card ids
  and headlines unchanged, with ratings changed only in Hall of Fame and
  Kings of the Era. A one-off simulation of 300 challenges per case: a club
  of 100 wins about 20% against Hall of Fame and World Cup Warriors (about
  2% before the challenge-side change).
- `tests/browser.cjs` with `SKIP_FIREFOX=1`: 55 event tiles under seven
  headings; seven group chips; the Leagues & Cups group lists its four
  events; a Brasileirão pack costs 3,000, holds one of its cards, shows
  Galactic stars, and uses the short ribbon.
- `tests/focus-browser.cjs` (all seven viewports) and
  `tests/input-browser.cjs`.
- Screenshots reviewed: headline and other cards of all five new events,
  Hall of Fame and Kings of the Era (before and after the stat-row fix), the
  events list, the World Cup Warriors page, and the Leagues & Cups pack
  chooser at 390×844.

Not verified: Firefox, Safari, and physical devices; the World Cup winner
list beyond the card names it was checked against; balance of the new
objectives and prices over real play.

### Football Cards: older event cards raised (2026-12-05, later)

Changed: every event's best card reaches at least 110 (was 101), so the
48 earlier events' cards rise by 7 to 9. The asset token stays
`?v=2026-12-02` (not released yet).

Passed (Chromium only):

- `node --test tests/logic.test.cjs`: 29 tests, now checking that every
  headline reaches 110, every event card is 102 or more, at least 400 are
  Mythic, and at least 200 are Galactic. A one-off comparison with the
  previous commit found all 660 ids and headlines unchanged: 516 cards rose
  by 9, 60 by 7 or 8, and the 84 Hall of Fame, Kings of the Era, and
  third-wave cards did not change. A one-off simulation of 300 challenges
  per case: a club of 95 wins 22% to 41% of older-event challenges.
- `tests/browser.cjs` with `SKIP_FIREFOX=1`, `tests/focus-browser.cjs`, and
  `tests/input-browser.cjs`.
- Screenshots reviewed: 21 cards from Golden Boot, Golden Gloves, Captains,
  Derby Day, Wonderkids, Samba Stars, and Los Blancos at 108 to 110.

Not verified: Firefox, Safari, and physical devices; balance over real play.

### Football Cards: GOATs, Ballon d’Or Stars, and eight more events (2026-12-05, later)

Changed: ten events in a fourth wave (GOATs, Ballon d’Or Stars, Free-Kick
Kings, Magicians, Modern Stars, and Premier League, LaLiga, Serie A,
Bundesliga, and Ligue 1 Legends), 120 more cards, and challenge sides that
play the event's other cards only within four of their target. The asset
token stays `?v=2026-12-02` (not released yet).

Passed (Chromium only):

- `node --test tests/logic.test.cjs`: 29 tests, now checking 65 events and
  780 cards, that the fourth wave is all Galactic with 120 headlines and
  3,000 packs, that no player is in two of its nine shared events, that
  the GOATs cover every position at 120 with Pelé as headline, that all 47
  Ballon d’Or winners and 33 free-kick takers have cards, that league
  events hold only that league's clubs, the nine headlines, the new
  objectives, and that a club of 111 meets one GOAT, not eleven. A one-off
  comparison with the previous commit found all 660 earlier cards
  unchanged (ids, ratings, stats, headlines, and order). A one-off
  simulation of 300 challenges per case: clubs of 91 to 111 win 6% to 39%
  of top-tier challenges.
- `tests/browser.cjs` with `SKIP_FIREFOX=1` (twice), `tests/focus-browser.cjs`,
  and `tests/input-browser.cjs`. One earlier run failed because a pack
  opened earlier in the test can drop a Golden Boot card; the check now
  counts the card the event pack adds.
- Screenshots reviewed: 20 new cards (two per event), the ten new icons at
  90 and 24 pixels, and the GOATs event page at phone width.

Not verified: Firefox, Safari, and physical devices; balance over real play.

### Football Cards: transfer market, play styles, and match detail (2026-12-05, later)

Changed: a Market tab (twelve listings with three event cards, search and buy
for any tradeable card, a transfer list of five with club bids after matches,
selling at once), fifteen play styles worked out from stats and position with
plus styles on event cards, a match model with long shots, headers,
breakaways, free kicks, penalties, fouls, yellow cards, corners, possession,
and expected goals, a fuller report with player ratings, club stats per card,
and save version 6. Duplicates now pay the new sell value. The asset token
stays `?v=2026-12-02` (not released yet).

Passed (Chromium only):

- `node --test tests/logic.test.cjs`: 32 tests. New: play styles (at most
  three, keeper styles only on keepers, sample players, event cards keep
  their base card's styles as plus styles, Spot-Kick and Penalty Saver change
  penalties); set pieces, fouls, bookings, and statistics that add up over
  200 matches (shots ≥ on target ≥ goals, saves match on-target shots,
  possession sums to 100, every kind of chance appears, penalties go in 60%
  to 92%, long shots and free kicks score less often than open play, ratings
  between 3 and 10); and the market (30 listings of twelve, one card per
  player, three event cards, best first; challenge prizes untradeable; for
  every card the cheapest listing costs more than the best possible bid,
  which beats an instant sale; search ignores accents and hides prizes; bids
  stay within 90% to 160% of value). A one-off simulation of 600 matches per
  level gave 2.4, 2.8, and 3.4 goals a match at 76, 86, and 95, about 14
  shots, 3.5 corners, 2.4 fouls, and 1.1 yellow cards.
- `tests/browser.cjs` with `SKIP_FIREFOX=1`: six tabs; a version 1 save
  upgrades to version 6 with a market list; after a match every starter has
  one game, goals for and against match the score, and the report shows
  eight statistics and eleven ratings; buying a listing (coins, the listing
  leaves, the detail sheet shows three play styles), search keeping focus
  while typing, buying from search, no challenge prize in search, listing a
  card, a two-tap instant sale, a listed card missing from Dissolve, new
  listings after a match, accepting a bid, and a listed card that is in a
  squad being dropped on load. `tests/focus-browser.cjs` and
  `tests/input-browser.cjs` also passed.
- Screenshots reviewed: the Market (buy, search, sell) at 420×860, 320×568
  (where the sell rows first squeezed names to two letters; their buttons
  now wrap below), 844×390, and 1280×900, all without horizontal scroll;
  the detail sheet with play styles and market buttons; a live yellow card
  and free kick; the full-time report with ratings; and the fifteen style
  icons at 36 and 11 pixels.

Not verified: Firefox, Safari, and physical devices; market balance over
real play.

### Football Cards: fifth event wave, eight play styles, and a direct market (2026-12-06)

Changed: ten more events (75 in all, 900 event cards): Tricksters, Kings of
the Air, Long-Range Snipers, El Clásico, and Chelsea, Arsenal, Manchester
City, PSG, Dortmund, and Portuguese Giants legends, with new objectives
(headers, long-range goals, fouls won in range, play styles in the XI),
icons, colours, and finishes; eight more play styles (Trickster, Poacher,
Clutch, Enforcer, Interceptor, Technician, Sweeper Keeper, Distributor),
with match effects and icons; the market remade for direct buying and
selling: 24 listings with six event cards, position chips (All, GK, DEF,
MID, ATT) on listings, search, and the sell list, up to 60 search results,
and selling at 85% of value straight away instead of a transfer list with
bids. Save stays version 6; an early version 6 transfer list is dropped on
load. The asset token stays `?v=2026-12-02` (not released yet).

Passed (Chromium only):

- `node --test tests/logic.test.cjs`: 32 tests. Updated: 75 events and 900
  event cards, with the fifth wave Galactic at 3,000 a pack, headlines at
  120, style events holding only that style, club events only those clubs,
  and named headlines (Messi, Hazard, Henry, Haaland); all 780 earlier event
  cards were also compared one by one with a snapshot from before the wave
  (ids, ratings, and stats unchanged). Fifth-wave objectives count fouls
  won, headers, long-range goals, and play styles in the XI. Play styles: 23
  styles, keeper styles only on keepers, every style on at least 10 base
  cards and under a quarter of them, Neymar a Trickster, Neuer a Sweeper
  Keeper, Ramos an Enforcer, Messi still Dribbler, Rapid, Dead Ball;
  Penalty Saver now checked on Buffon. Market: 24 listings with six event
  cards; for every card the cheapest listing costs more than a sale pays
  and a sale never pays more than value; search returns up to 60, a
  position group alone lists its 60 best and narrows a text search; every
  position is in one group; no bids exist; selling a Standard pack's cards
  returns about 260 coins on average against its 300 price.
- A one-off simulation of 600 matches per level after the new styles: 2.36,
  2.78, and 3.66 goals a match at 76, 86, and 95; about 14.5 shots, 3.5
  corners, 2.4 to 3.0 fouls, 1.1 to 1.5 yellow cards; penalties scored 69%,
  72%, and 85%.
- `tests/browser.cjs` with `SKIP_FIREFOX=1`, run four times, all passed
  after one fix below: 24 listings; an early version 6 transfer list dropped
  on load; buying a listing; the GK chip showing only keepers in the
  listings and the 60 best keepers in search; buying from search while
  filtered; no list, accept, or remove buttons; a two-tap sale from the Sell
  list and from the detail sheet, paying the sale price; squad players not
  for sale; 24 new listings after a match; 75 event tiles; sixteen Clubs
  event packs, Portuguese Giants at 3,000. One run failed on an album count
  that assumed no earlier Golden Boot card, although an earlier random pack
  can drop one (the test's own comment says so); the check now counts from
  what the club already had. `tests/focus-browser.cjs` and
  `tests/input-browser.cjs` also passed.
- Screenshots reviewed: the Market (buy, the ATT filter, sell) at 390×860
  and 320×860, with no row overflow and no horizontal scroll; Neymar's
  detail sheet listing Trickster; one card from each new event at 1100
  wide; the Clubs event tiles; and the ten event icons and eight style
  icons at full size and at 24 and 11 pixels.

Not verified: Firefox, Safari, and physical devices; market balance over
real play.

### Football Cards: Club page, achievements, and motion (2026-12-06, later)

Scope: a Club tab (the new landing view) with an editable original badge and
name, club level and XP, recent results, record, trophy cabinet, club
players, collection rings, and 35 achievements; save version 7; tab icons, a
view-enter slide, a floating coin chip, toasts, and a dot on the Club tab;
squad line ratings; and a stat hexagon on the card detail sheet. Environment:
Linux container, Playwright Chromium (desktop emulation), Python static
server.

- `node --test tests/logic.test.cjs`: 33 of 33 passed. The new test checks
  the level curve (level 2 at 100 XP, 3 at 250, 5 at 700, 10 at 2,700, 20 at
  10,450, a cap at 99), level rewards (a Premium pack every fifth level), the
  club summary (junk numbers count as zero; an incomplete XI rates 0), club
  XP, unique achievement ids in known groups, progress capped at the goal,
  claimed and ready states, and nothing ready for a new club.
- `tests/browser.cjs` with `SKIP_FIREFOX=1`: passed. New checks: the Club
  tab opens first, named “My Club” at level 1 with nothing to claim and all
  35 achievements listed; a version 1 save upgrades to version 7 at its
  earned level (2) with no back pay; with five wins, First Win is ready, the
  Club tab's accessible name counts what is ready, recent results list in
  order, and claiming pays 100 coins once; the badge sheet changes emblem,
  shape, and colour, and renaming trims and collapses spaces; a 3–0 friendly
  from 203 XP reaches level 3, paying 300 coins (named in the full-time
  message), records the result and a clean sheet, and the Club tab then
  shows level 3 and three results; seven tabs. The test now opens the Packs
  tab before its first pack. Club shortcut buttons use their own `go` action,
  because a second `data-action="tab"` button broke the tab selectors.
- `tests/focus-browser.cjs` passed. `tests/input-browser.cjs` passed after
  its restricted-storage case was pointed at the Packs tab; it also checks
  that the Club page renders without storage.
- Screenshots reviewed at 390×844, 320×568, and 844×390: the Club page top
  and achievements list, the badge sheet, the Squad tab with line ratings,
  and a card's detail sheet with the stat hexagon; then an achievement claim
  at 390×844 showing the toast and the +100 coin chip. Fixes made from them:
  at 320 wide the Market tab label was cut off, the level pill wrapped, and
  the badge sheet split “Riverside” mid-word; Claim buttons turned dark on
  hover; the coin chip sat outside the visible stats.
- The hosted build passed its checks (`check.cjs`, `sync.cjs`,
  `hosted-play.cjs`, `hosted-squads.cjs`, `hosted-market.cjs`), after
  `check.cjs` and `sync.cjs` were pointed at the Packs tab.

- Reduced motion (Chromium emulation of `prefers-reduced-motion: reduce`): no
  view slide, no coin chip or bump after a claim, and no animation on the XP
  bar, results, rings, Claim buttons, the tab dot, toasts, or line bars.

Not verified: Firefox, Safari, and physical devices.

### Football Cards: packs and events look (2026-12-06, later)

Scope: the Packs tab (spotlight stage, foil packs, odds bar, pack-type cards,
Open button, dark opening screen) and the Events screens (header, featured
event, group jumps, poster tiles, event page banner, objectives path,
challenge panel, dark missing cards). Environment: Linux container,
Playwright Chromium (desktop emulation), Python static server.

- `node --test tests/logic.test.cjs`: 33 of 33 passed (no rule changes).
- `tests/browser.cjs` with `SKIP_FIREFOX=1`: passed, with new checks: the
  odds bar's text for Standard (Common 50%, Rare 35%, Epic 13%, Legend 2%) and
  Legend (Rare 40%, Epic 45%, Legend 15%), the Legend pack art, the chosen pack
  type pressed; Golden Boot featured when it is the event furthest along; the
  Clubs chip moving focus to the Clubs heading. The 75 tiles, seven group
  headings, and three objectives are unchanged.
- `tests/focus-browser.cjs` and `tests/input-browser.cjs` passed.
- Screenshots reviewed at 390×844, 320×568, 844×390, and 1280×900: Nation &
  era, Teams (the white Real Madrid pack, whose era label had been white on
  white), and Events packs; a Legend Brazil pack; the Events header,
  featured event, tiles, and the Clubs jump; a ready challenge (Magicians)
  and a won one (Golden Boot); and a Premium pack opening, face down, one
  card turned, and all turned. Fixes made from them: a won challenge showed
  no reward card (its button had no width) and kept the gold “ready” frame;
  the event banner repeated the card boost.
- Reduced motion (Chromium emulation): the pack does not float, the foil,
  stars, and Open shine are off, the Ready pill and featured Play button do
  not pulse, tiles do not shine, and the challenge card stays still.
- The hosted build passed its checks (`check.cjs`, `sync.cjs`,
  `hosted-play.cjs`, `hosted-squads.cjs`, `hosted-market.cjs`).

Not verified: Firefox, Safari, and physical devices.

### Football Cards: cup match wins count for events (2026-12-06, fix)

Scope: a bug report that winning cup matches did not advance "Win N cup
matches" objectives (Champagne Football, Rossoneri, Millennium Stars,
Globetrotters, Champions of Europe, Ligue 1 Legends, and Chelsea Legends).
Cause: the full-time summary in `game.js` never said which competition the
match was in, and the objective counts only cup-mode wins. Fix: the summary
now carries the match mode. Environment: Linux container, Playwright Chromium
(desktop emulation), Python static server.

- `tests/browser.cjs` gained two checks: a won cup group match adds one to
  every "Win N cup matches" objective, and a knockout decided on penalties
  adds one only when the club wins the shootout. With the old `game.js` the
  first check failed (no objective moved); with the fix it passes.
- `node --test tests/logic.test.cjs`: 33 of 33 passed (the rule was already
  right; the logic test already covered a cup-mode summary).
- `tests/browser.cjs` with `SKIP_FIREFOX=1`, `tests/focus-browser.cjs`, and
  `tests/input-browser.cjs` passed.
- Cup wins played before this fix were never recorded, so they cannot be
  credited; progress counts from the next cup win.

Not verified: Firefox, Safari, and physical devices.

### Football Cards: 3D look (2026-12-06, later)

Scope: the 3D match camera and shootout, the tilted squad pitch, 3D packs,
dealt and spinning cards, tilting tiles, and pressable buttons. Environment:
Linux container, Playwright Chromium (desktop emulation), Python static
server.

- `node --test tests/logic.test.cjs`: 33 of 33 passed (no rule changes).
- `tests/browser.cjs` with `SKIP_FIREFOX=1`, `tests/focus-browser.cjs`, and
  `tests/input-browser.cjs` passed with no console errors. They still count
  five face-down cards, one and then five turned, eleven squad players, and
  one pack on the stage.
- Matches reviewed at 320×568, 390×844, 768×1024, 844×390, and 1280×900: the
  pitch fills the canvas in perspective, with players drawn far to near and
  goals, boards, terraces, and floodlights in place. A semi-final shootout
  was reviewed before and during a kick at 390×844 and 844×390.
- Squad pitch at 320×568, 390×844, 568×320, 700×330, 768×1024, 800×600,
  844×390, 1280×900, and 1440×900: every player button is at least 44 px and
  is the topmost element at its centre (checked with `elementFromPoint`).
  First fix: at 320×568 and 568×320 the turf had no height and the players
  sat at the bottom, because the pitch's height came only from min-height
  and container units read it as zero. An explicit flex basis fixed it.
- Packs, opening, and the player sheet at 390×844 and 844×390: the pack
  turns with its edge showing, cards deal in, the sheet's card spins in, and
  dragging it 140 px shows the back, then it settles on its front (`--spin`
  back to 0deg).
- Reduced motion (Chromium emulation): the pack holds still at an angle
  (no animation), face-down cards and the sheet's card have no animation
  and no transition, and the camera does not drift.
- The hosted build passed its checks (`check.cjs`, `sync.cjs`,
  `hosted-play.cjs`, `hosted-squads.cjs`, `hosted-market.cjs`).

Not verified: Firefox, Safari, physical devices, and touch drag on a real
screen (the spin was dragged with an emulated mouse).

### Football Cards: squad players over the picker on iPad (2026-12-06, fix)

Scope: a screenshot from the user's iPad showed squad players drawn on top
of the “Choose ST” picker. Cause: the 3D squad pitch stacks players by depth
(z-index up to 30) and sheets sit at z-index 2. Chromium keeps those players
inside the pitch because the pitch is a size container; Safari did not, so
they rose above the sheet. Fix: the pitch, and the card reveal, are isolated
layers (`isolation: isolate`).

- Chromium cannot reproduce the bug: with the fix removed, no player showed
  through the picker at 1180×820, because Chromium still keeps them inside
  the size container. The fix was not verified in Safari here (no WebKit
  in this environment); it relies on `isolation: isolate`, which creates a
  stacking context in every browser.
- `tests/browser.cjs` now opens the picker and checks that the pitch is
  isolated and that no player button is the topmost element at its centre.
  It passed, with `tests/focus-browser.cjs` and `tests/input-browser.cjs`.
- Every other z-index above 2 in the game sits inside a rotated or isolated
  parent (card badges, reveal teasers, premium pack foil) or is meant to be
  on top (toasts).

Not verified: Safari on a real iPad.

### Football Cards: squad picker search and filters (2026-12-06)

Scope: the sheet that opens from a squad slot gets a search box, a position
row (Fits, All, GK, DEF, MID, ATT), rarity and era lists, an Event cards
toggle, a sort list, a match count, and Clear.

- `node --test tests/logic.test.cjs`: 34 passed. A new test covers
  `cardMatches` (every word must match; accents and case ignored) and
  `squadChoices` (fits, position groups, rarity, era, event cards, search,
  and the four sorts, without changing the list passed in). The market
  search test still passes with the shared matcher.
- `tests/browser.cjs` now types in the picker (no matches, then Escape
  clears it and keeps the sheet open, with focus kept while typing), shows
  all positions, searches a player's name in capitals, filters by rarity,
  and checks that Clear brings back the natural fits. It passed, with
  `tests/focus-browser.cjs` and `tests/input-browser.cjs`.
- Chromium screenshots at 390×844, 844×390, 1280×900, 320×568, 768×1024,
  and 568×320, with 566 owned cards: every picker control is at least
  44 px, nothing scrolls sideways, the search box stays at the top while
  the list scrolls, and the count reads “Best 150 of 566 players”,
  “63 players found” for “brazil”, and “6 players found” with Legend added.
  At 320×568, 844×390, and 568×320 (boards under 430 px tall) the filters
  fold behind a Filters button and players show without scrolling.
- The rebuilt hosted page passed its checks (sync, play, squads, market),
  plus a picker check at 1180×820: search, all positions, and sort by name.

Not verified: Safari or a real iPad (native select lists and the search
box's own clear button look different there), and screen reader output.

### Football Cards: more coins from matches (2026-12-07)

Scope: `matchReward` pays about twice as much (base 250 at OVR 72 plus 40 a
point, floor 200, 25 a goal).

- `node --test tests/logic.test.cjs`: 34 passed. The rewards test now pins
  exact amounts: 570 for a normal win over OVR 80, 645 with three goals,
  280 for a 1–1 draw, 115 for a loss, and 160 for an easy win over OVR 60.
- `tests/browser.cjs` passed, including its check that a finished match adds
  exactly the coins the full-time message shows; `tests/input-browser.cjs`
  passed.
- The rebuilt hosted page passed its checks (sync, play, squads, market,
  picker).

### Football Cards: event drafts (2026-12-07)

Scope: the Packs tab's event packs become event drafts (rail of events,
title, three featured players, guarantee counters, 1 draft and 10 drafts),
with a tenth-draft guarantee of a featured player and a ten-draft option.

- `node --test tests/logic.test.cjs`: 34 passed. The pack test now checks
  that every event has three featured players (its best, never the
  challenge card), that a guaranteed draft gives the missing featured
  player, and that it draws a missing card instead once all three are owned.
- `tests/browser.cjs` passed. It checks the draft title and featured panels,
  that “Next draft” shows at nine drafts and the next draft gives a featured
  player and restarts the count, that ten drafts open thirty cards with ten
  event cards and cost exactly ten times one (less duplicate coins), the
  “Again” price, the i panel, and that More moves focus to the card list.
  The rail keeps the chosen event in view, upright or across.
  `tests/focus-browser.cjs` and `tests/input-browser.cjs` also passed.
- The first full run failed: “Again” read a pack type that reward openings
  do not have, so a reward after a match never showed Done. Fixed, then
  everything passed.
- Chromium screenshots at 1180×820, 1280×900, 768×1024, 390×844, 844×390,
  and 320×568: no control under 44 px, no sideways scroll, and no console
  errors. On the 1180×820 board the stage fits with both buttons in view.
  Six event colour schemes were checked for readable text, and reduced
  motion turns off the panels' rise and shine.
- The rebuilt hosted page passed its checks (sync, play, squads, market,
  picker) and a draft check (title, three featured players, both buttons
  disabled at 1,000 coins, the i panel).

Not verified: Safari or a real iPad, and screen reader output.

### Football Cards: twelve more events, regular cards two higher (2026-12-07)

- `node --test tests/logic.test.cjs` passed (35 tests). The events test now
  expects 87 events and 1,044 event cards, checks that the sixth wave's
  style events hold only players with that style and its club events only
  those clubs (both Roma and Lazio, both Boca and River), that its cards
  are all Galactic at 3,000 coins, and its headlines (Pelé, Maradona,
  Careca, Gullit). A new test checks the lift: Pelé's ’60s card is 99, every
  regular card is 74 to 99 with the rarity of its rating, the rarity counts
  are unchanged (785, 1,152, 481, 107), and event cards keep their ratings.
  The penalty test now looks for strikers with listed finishing 90 and 92.
- A one-off script loaded the previous commit's rules beside the new ones:
  all 900 earlier event cards have the same ids, order, ratings, stats, and
  play styles; every regular card is exactly two higher with the same
  rarity and styles; every earlier boost is two lower.
- The twelve icons were drawn large and at 20 px on their event colours.
- Chromium screenshots: the Spurs (white) and Superclásico drafts at
  1180×820, the Spurs, Superclásico, Napoli, and Twelve Yards drafts at
  390×844, the Events list and the Eredivisie page at 390×844. No console
  errors, no control under 44 px, no sideways scroll.
- The first 390×844 draft screenshot showed phone tabs breaking words
  inside (“ATLÉTIC/O”, “LEGEND/S”). A script then read every draft tab name
  at 1180×820, 768×1024, 390×844, 320×568, and 844×390: with names across
  the full tab it still found Superclásico, Powerhouses, and Globetrotters
  broken on phones; with the smaller phone font and wider tabs, the only
  break left is at the hyphen in “Full-Backs”.
- `tests/browser.cjs` failed twice on numbers the change moves: Santos
  Neymar's rating in the evolution note (84, now 86) and the count of club
  events (16, now 21). The note check now reads the rating from the rules
  (and checks it is 86), the club rail expects 21, Leagues & Cups ends with
  Eredivisie (and stays in view when chosen), and a new check opens the
  Superclásico draft (3,000 coins, featured players after Maradona). The
  Events list checks all 87 tiles have an icon. Then it passed;
  `tests/focus-browser.cjs` and `tests/input-browser.cjs` passed.
- The rebuilt hosted page passed its checks (sync, play, squads, market,
  picker, draft).

Not verified: Safari or a real iPad.

### Football Cards: six more Legends and six more Specials events (2026-12-07)

- `node --test tests/logic.test.cjs` passed (35 tests). The events test now
  expects 99 events and 1,188 event cards, treats Born Leaders and
  Evergreens as picking alone, and checks the new rules: treble sides in
  their decades, one hero per nation and each its nation's best card, one
  icon per club and each the best card there, World Cup winners at a
  European champion, no World Cup or Ballon d’Or winners in Uncrowned
  Kings, each Last Dance card the career's last and below its peak, the
  style events' play styles, keepers only in Sweeper Keepers, careers
  across three decades, and smaller big-five clubs. Legends lists ten
  events and Specials 24; every new card is Galactic at 3,000 coins.
- Loading the previous commit's rules beside the new ones: every earlier
  event card and regular card is unchanged.
- The twelve icons were drawn large and at 20 px on their event colours.
- Chromium screenshots of The Last Dance draft at 1180×820, four new
  drafts at 390×844, and the Events list: no console errors, no control
  under 44 px, no sideways scroll. The tab-name script still finds no word
  broken inside at five sizes.
- A script read every Events tile at 1180×820, 768×1024, 390×844, and
  320×568: three new blurbs were cut to two lines (Treble Winners,
  Uncrowned Kings, Box to Box) and were shortened; none of the new ones is
  cut now. Seven older blurbs are still cut on phones, as before.
- `tests/browser.cjs` first failed on the Legends rail count (4, now 10);
  it now also checks the Legends list, The Last Dance draft at 3,000 coins,
  24 Specials, and that Giant Killers stays in view at the end of the rail.
  Then it passed; `tests/focus-browser.cjs` and `tests/input-browser.cjs` passed.
- The rebuilt hosted page passed its checks (sync, play, squads, market,
  picker, draft).

Not verified: Safari or a real iPad.

### Football Cards: eight more Nations and six more Eras events (2026-12-07)

- `node --test tests/logic.test.cjs` passed (35 tests). The events test now
  expects 113 events and 1,356 event cards, with the Fabulous Fifties, the
  eight nations, and the five other eras as three more top-tier waves. It
  checks each nation event's countries and first objective, both Yugoslavia
  and Serbia and all three of the USSR, Russia, and Ukraine, Fifties cards
  dated before 1960, Sixties and Seventies cards in their decades, Mixtape,
  Y2K, and Then and Now careers in both decades, and the headlines
  (Puskás, Yashin, Nedvěd, Maradona, Pelé, Cruyff, Ronaldo, Messi). Nations
  lists 26 events and Eras 13; every new card is Galactic at 3,000 coins.
- The first run failed two search tests: “brazil” also found Yugoslavia's
  cards, because the event was named Balkan Brazil and search reads event
  names. It was renamed Balkan Maestros, and then all 35 passed.
- Loading the previous commit's rules beside the new ones: every earlier
  event card and regular card is unchanged. All 168 new cards are Galactic
  (110 or more), and all card ids are unique.
- The fourteen icons were drawn large and at 20 px on their event colours;
  the Balkan Maestros sun was redrawn as a ball.
- Chromium screenshots of the Soviet School draft at 1180×820, four new
  drafts at 390×844, the Events list, and an event page: no console
  errors, no control under 44 px, no sideways scroll. The tab-name script
  finds no word broken inside at five sizes, except at the hyphen in
  “Full-Backs”, as before.
- A script read every Events tile at 1180×820, 768×1024, 390×844, and
  320×568: Belgian Diamonds' blurb was cut to two lines and was shortened;
  none of the new ones is cut now. Seven older blurbs are still cut on
  phones, as before.
- `tests/browser.cjs` passed with 113 event tiles; it now also checks 26
  nation events, the Czech Mates draft at 3,000 coins, that Czech Mates
  stays in view at the end of the rail, the Eras list, and the Y2K draft's
  featured players. `tests/focus-browser.cjs` passed in Chromium: Firefox
  is not installed here, and the first run left out `SKIP_FIREFOX=1`.
  `tests/input-browser.cjs` passed.
- The rebuilt hosted page passed its checks (sync, play, squads, market,
  picker, draft).

Not verified: Safari or a real iPad.

### Football Cards: card face after the user's examples (2026-12-07)

- Chromium screenshots at 2× of sixteen kinds of card side by side
  (Common, Rare, Epic, Legend, Mythic, Galactic, Hall of Fame, Nations,
  Clubs, Eras, Specials, crowned and plain), at 1180 and 390 wide, and of
  the cards in their places: pack backs and the five-card reveal, the
  album, the Y2K event grid and its detail sheet, the Samba Stars draft
  at 1180×820 and 390×844, and 62 px squad cards. No console errors, no
  control under 44 px, no sideways scroll.
- Problems seen in those screenshots and fixed: long names were cut
  (“SHEVCHE…”) until the name size followed its length; the Hall of Fame
  name was dark on a dark fade; Common cards lost their stone fade to the
  default; the short hair shape read as a cap and got a ragged fringe;
  the draft's featured panels still showed the old big shirt.
- With reduced motion, no element on a card animates (the Galactic frame
  shine included).
- `node --test tests/logic.test.cjs` passed (35 tests). `tests/browser.cjs`
  passed unchanged, including its play-style badge, Galactic stars, and
  event ribbon checks. `SKIP_FIREFOX=1 tests/focus-browser.cjs` passed in
  Chromium at all seven sizes; `tests/input-browser.cjs` passed.
- The rebuilt hosted page passed its checks (sync, play, squads, market,
  picker, draft).

Not verified: Safari, Firefox, or a real phone or iPad.

### Football Cards: a twist and a scene for every event (2026-12-07, later)

- Balance by simulation (scratch scripts, not in the repo): for each of
  the 113 events, a bisection over the opponent's edge with 240 matches a
  step, played by a 96-rated club whose XI leans on players who fit the
  goal or have the styles that help it. The resulting table puts every
  twist at 17–38% of tries met (median 23%); the old plain challenge was
  beaten about 19% of the time by the same club. Twenty-seven twists were
  measured again after changes. Several first picks were replaced because
  no opponent strength made them fair, among them a 1–0 win over 90
  minutes (about 3%), a free-kick goal (3%), a set-piece goal (about
  10%), a goal on the break in the last 15 minutes (1%), a header in the
  last 30 minutes (6%), and a late winner from a goal down (5%).
- A second check with a club that does not build for the goal (players
  within 4 of 96, a light lean) put the median at 19%. For goals that
  name players its XI rarely has (Spurs, Napoli, Asian players), it
  scores 0%, which is what the event page's “0 of your XI fit” warns
  about; the event's own cards fit 70 of the 73 player goals.
- Chromium screenshots at 390×844 and 1180×820 of 18 event heads and
  challenge panels, the event list and hovered tiles, the featured event,
  and the Hall of Fame, Eras, and Samba drafts; and of live matches:
  Anfield Nights starting 0–3 at 46′ with its banner, Czech Mates going
  straight to penalties (a shootout win with a miss left the challenge
  open), and Samba Stars playing the second half only. No console errors.
  Fixed from those screenshots: chalk lines over text, too-strong
  equaliser bars and pop-art rings, flare smoke lost on red, “0–0”
  breaking across lines, “To win: Win”, the kick-off banner cutting long
  twists, and the featured event's twist being cut at 390.
- With reduced motion, scenes, marks, and the entrance do not move.
- `node --test tests/logic.test.cjs` passed (36 tests; the new one checks
  that every event has its own twist, that late, golden-goal, and
  straight-to-penalty starts play as described, each goal's test, the
  style hints, and that every twist is met within 60 tries).
  `tests/browser.cjs` passed with a rewritten Golden Boot run (the tile's
  tag, the twist panel, the scene, a 2–1 win that leaves the challenge
  open, then a 3–1 win that completes it).
  `SKIP_FIREFOX=1 tests/focus-browser.cjs` passed at all seven sizes in
  Chromium; `tests/input-browser.cjs` passed.
- The rebuilt hosted page passed its checks (sync, play, squads, market,
  picker, draft).

Not verified: Safari, Firefox, or a real phone or iPad; how the scenes
feel on a slow device.

### Football Cards: three Super events and Cosmic cards (2026-12-08)

- `node --test tests/logic.test.cjs` passed (37 tests). Updated: 116
  events (113 regular), 1,365 event cards, a maximum of 130 with regular
  event cards capped at 120, and only Super cards Cosmic. The new test
  checks each Super event's three cards (123, 126, 130, the right
  players), that none is tradeable or in packs, drafts, or 30 market
  rolls, that each round has its own twist, that the side fields the
  round's prize and is never below its target or floor (clubs of 90, 100,
  116, and 120), what meets each round's twist, and the Hard-only
  objectives.
- `tests/browser.cjs` passed with a new Super run: the three Super tiles,
  the Super group first, no drafts, round 1 of Immortals kicking off at
  1–1 on Hard with its stage line, a 2–1 win paying Cruyff 123 and
  2,500 coins, round 2 left open by a 2–0 win (it needs three goals), and
  the Cosmic card's sheet with no sell, buy, dissolve, or evolve button.
  `SKIP_FIREFOX=1 tests/focus-browser.cjs` passed at all seven sizes in
  Chromium; `tests/input-browser.cjs` passed.
- Win rates from simulated matches (scratch script, 400 matches per
  round, Hard): see `docs/DECISIONS.md`.
- Chromium screenshots at 390×844 and 1180×820 of the event list, the
  Super tiles, the Immortals page (objectives, rounds, the play button,
  cards), the Titans rounds, a round 3 kick-off banner, the full-time
  summary, the reveal of Pelé 130, and its card sheet. No console
  errors. Fixed from those: a start like “1–1 with 20 minutes left” broke
  after the score on every event page, and the 123 and 126 Super cards
  could be sold.

Not verified: Safari, Firefox, or a real phone or iPad; a full Super
event played by hand from objectives to the 130 card.

### Football Cards: start screen and accounts (2026-12-08)

- `node --test tests/logic.test.cjs` passed (37 tests; no rule changes).
- `tests/browser.cjs` passed in Chromium. Every Football Cards reload now
  goes through the start screen. New run: the owner line on the Club tab,
  the way back from Club, focus on the account in play and its spoken
  label, the new-account form (Escape goes back), making “Leo” (Leo FC,
  1,000 coins, a separate save that spends its own coins), switching back,
  a reload that remembers the account in play and shows the loading bar,
  a host page's list and a newer club merging in, renaming, two-tap
  deletion (the club's save goes, the id is remembered as deleted), the
  last account that cannot be deleted, and six accounts disabling “New
  account”.
- `SKIP_FIREFOX=1 tests/focus-browser.cjs` passed at all seven sizes in
  Chromium; `tests/input-browser.cjs` passed. The focus test first crashed
  the headless browser at 320×568 on entering fullscreen; hiding parts of
  the page one at a time traced it to a “Switch account” button added to
  the settings menu, which was removed.
- Hosted copy: a scratch check with a fake per-viewer store adopted a
  newer stored club, stored a pack's spend, wrote a first club and list
  to an empty store, showed an account made elsewhere and played its
  stored club, stored a new account's club on its own, and deleted that
  document with the account. With no store, the start screen was ready in
  about 1.8 seconds. The other hosted checks (play, squads, market,
  picker, draft, layout) passed after clicking through the start screen.
- Chromium screenshots at 390×844, 1180×820, 320×568, and 568×320 of the
  loading bar, the account list, the new-account form, the club page, two
  accounts, and the manage view. No console errors. Fixed from those: the
  card fan was hidden on phones while loading; the first account showed
  0 coins and no rating until it was played; at 320×568 and 568×320 the
  new-account form ran off the right of the board (the name field's own
  width held its column open); and on short boards the stadium lamps
  crossed the title once it moved to the top.

Not verified: Safari, Firefox, or a real phone or iPad; syncing between
two real devices through the hosted page.

### Football Cards: harder event objectives, three events at a time (2026-12-08)

- `node --test tests/logic.test.cjs` passed (37 tests). Updated: the new
  goals and texts (with each one's old goal), one result no longer
  completing a repeated feat or a themed win, and a new check that only
  joined events count, never on Easy, while an evolution counts and Super
  objectives need no slot.
- `tests/browser.cjs` passed in Chromium. New: a version 7 save keeps its
  completed objectives, carries its other progress, and joins the three
  open events furthest along; a cup match win counts for the three joined
  events only; three free slots; join, focus on Leave, leave (progress
  kept), three joined events with their tags and the Joined 3/3 stat,
  swapping one out; the joined event featured; a 4–0 win on Easy counting
  for nothing, with the report saying so; and a 4–0 win on Hard finishing
  Golden Boot's objectives and freeing its slot.
- `SKIP_FIREFOX=1 tests/focus-browser.cjs` and `tests/input-browser.cjs`
  passed. The hosted checks passed after a rebuild.
- Payout simulations (scratch scripts, friendlies on Normal): see
  `docs/DECISIONS.md`.
- Chromium screenshots at 390×844 and 1180×820 of the Events screen with
  two joined events and a free slot, and of an event page joined, not
  joined, and with every slot taken. Fixed from those: the slots used a
  class name the squad pitch already used, so all three sat on top of
  each other, and the Cards stat label was cut off.

Not verified: Safari, Firefox, or a real phone or iPad; how the new pace
feels over a long run of real play.

### Football Cards: packs cost two and a half times as much (2026-12-08)

- `node --test tests/logic.test.cjs` passed (37 tests). Updated: event
  draft prices (3,750 and 7,500), the three pack prices, a duplicate event
  card paying what it did before, and a Standard pack reselling for under
  half its price.
- `tests/browser.cjs` updated for the new draft prices (the draft buttons'
  labels, a first-wave draft taking 3,750 coins, a Galactic one 7,500) and
  given enough coins for its drafts. It passed in Chromium, as did
  `tests/input-browser.cjs` (a new club opens its first Standard pack with
  the 1,000 starting coins) and `SKIP_FIREFOX=1 tests/focus-browser.cjs`.
- The hosted checks passed after a rebuild; the hosted draft screen reads
  “1 draft for 3,750 coins” and “10 drafts for 37,500 coins”.
- Coins per match: a scratch simulation (60 clubs, 20 friendlies each);
  see `docs/DECISIONS.md`.

Not verified: Safari, Firefox, or a real phone or iPad; how the new
prices feel over a long run of real play.

### Football Cards: half the coins, harder odds (2026-12-09)

- `node --test tests/logic.test.cjs` passed (37 tests). Updated: match
  coins (285 for a normal win over OVR 80, 80 at the floor on Easy),
  level coins, and the share of packs with an event card. New: the odds
  of every pack and of a draft's other cards, the event card chances, and
  6,000 ordinary drafts giving a featured player in 1 of 9 (within 2
  points).
- `tests/browser.cjs` passed in Chromium, updated for the odds the Packs
  screen shows, First Win paying 50, level 3 paying 150, and a Super
  round paying 1,250. `tests/input-browser.cjs` and
  `SKIP_FIREFOX=1 tests/focus-browser.cjs` passed.
- The hosted checks passed after a rebuild.
- Chromium screenshots at 390×844 of the Packs screen (Common 62%, Rare
  28%, Epic 9%, Legend 1%, 1% event card chance) and of a draft's i panel
  with the longer text; both fit with no sideways scroll and no console
  errors.
- Pace and odds: scratch simulations (60 clubs, 20 friendlies each;
  20,000 packs per type; 400 runs of drafts); see `docs/DECISIONS.md`.

Not verified: Safari, Firefox, or a real phone or iPad; how the slower
pace feels over a long run of real play.

### Football Cards: a dearer market (2026-12-09)

- `node --test tests/logic.test.cjs` passed (37 tests). New: Messi 99 at
  9,300 and Pirlo 92 at 2,900, their sale prices unchanged (940 and 340),
  and a new list at 375. A scratch script compared every card before and
  after: no sale or duplicate value changed, no event card price changed,
  and regular prices rose 2.40 to 2.63 times (rounding).
- `tests/browser.cjs` passed in Chromium unchanged (its market steps
  read prices from the logic), as did `tests/input-browser.cjs` and
  `SKIP_FIREFOX=1 tests/focus-browser.cjs`.
- The hosted checks passed after a rebuild (a new club still buys the
  cheapest listing with its starting coins).
- Chromium screenshots at 390×844 of the market and of a search for
  Messi (prices up to 24,800): no button text cut off, no sideways scroll,
  no console errors.

Not verified: Safari, Firefox, or a real phone or iPad.

### Football Cards: event drafts with pool A and pool B (2026-12-09)

- `node --test tests/logic.test.cjs` passed (37 tests). Rewritten: the
  draft checks. New: the pools' sizes, chances, and guarantees; every
  regular event's eleven draft cards in pools A, B, and the rest, best
  first, with chances adding to one; 20,000 drafts giving pool A in about
  1% and pool B in about 4%; a draft repeating cards the club has; and a
  guaranteed draft giving the missing player from its pool, or drawing as
  usual once that pool is complete.
- `tests/browser.cjs` passed in Chromium. New: an old save's single count
  showing as pool A's (41 drafts) with pool B at 20; with both due, Next
  draft and After pool A, then a pool A player, then a pool B player in
  the next draft, each count starting again; a first-wave draft that may
  repeat a card (its coins counted with any duplicate refund, also for the
  Galactic draft); and the i panel's text. It ran before the counter-row
  CSS fix below, which only applies to boards narrower than 420 pixels;
  `SKIP_FIREFOX=1 tests/focus-browser.cjs` passed again after it, and
  `tests/input-browser.cjs` passed.
- The hosted checks passed after a rebuild.
- Chromium screenshots at 390×844, 320×568, and 1180×820 of the draft
  screen (with pool A 13 drafts away and pool B due), its i panel, and the
  event's card list with Pool A and Pool B tags. Fixed from them: at 320
  wide the counter rows ran past the board and cut off their counts (the
  grid column took the rows' full unwrapped width); the column is now
  capped, so the label shortens to “player…” and the count shows. No
  sideways scroll and no console errors at any size.
- Draft pace: a scratch simulation (3,000 runs); see `docs/DECISIONS.md`.

Not verified: Safari, Firefox, or a real phone or iPad; how the pools
feel over a long run of real drafting.

### Football Cards: drafts that may hold no event card (2026-12-09)

- `node --test tests/logic.test.cjs` passed (37 tests). Updated: 400
  drafts with at most one event card each, about 40% holding one; 30,000
  drafts with no event card in about 60%, pool A in about 0.4%, and pool B
  in about 1.6%; each event's draft chances adding to 40%.
- `tests/browser.cjs` passed in Chromium. Updated: a first-wave draft and
  the first Kings of the Era draft may hold no event card, and the summary
  says “1 Golden Boot card” or “No Golden Boot card this time”; ten drafts
  hold at most ten event cards and the summary counts them; the Galactic
  draft is set to a due pool B guarantee, so it always holds its event
  card; the i panel's new text. `tests/input-browser.cjs` and
  `SKIP_FIREFOX=1 tests/focus-browser.cjs` passed.
- The hosted checks passed after a rebuild.
- Chromium screenshots at 390×844 of a draft with no event card (“No Hall
  of Fame card this time · 3 new”), one with an event card, ten drafts
  (“4 Hall of Fame cards · 28 new · …”), and the i panel; no sideways
  scroll and no console errors.
- Draft pace: a scratch simulation (3,000 runs); see `docs/DECISIONS.md`.

Not verified: Safari, Firefox, or a real phone or iPad.

### Football Cards: a more realistic match and fourteen formations (2026-12-09)

- `node --test tests/logic.test.cjs` passed (38 tests). New: fourteen
  formations, each with eleven slots, a back line that matches its name,
  and a profile whose attack, midfield, and defence add up to 9; with the
  same players, a midfield shape keeps at least 8 points more of the ball,
  a defensive shape concedes under 0.85 times the shots of an attacking
  one, an attacking shape takes over 1.15 times the shots, a wide shape
  scores more of its goals with headers, and more goals come after the
  60th minute than in the first 30; a side down to ten (300 matches)
  scores less, concedes more, and keeps less of the ball. Rewritten: the
  set-piece and statistics test, for blocks, offsides, corners from the
  taker's delivery, counters after a tackle or block, red cards (never a
  keeper; a sent-off player plays no more), stoppage time only at 45 and
  90, and per-side ranges for shots, shots on target, corners, offsides,
  fouls, yellow cards, saves, goals, expected goals, penalties, and red
  cards.
- `tests/browser.cjs` passed in Chromium. New: the formation sheet (14
  tiles, the current one pressed, the 5-4-1 tile's spoken text), picking
  3-5-2 and the diamond (the sheet closes, eleven players, the save and the
  button's label change); a scripted match with a second yellow at 2′ that
  shows in the timeline as a red card, a clock that reaches 45+N′, and a
  report with Offsides and Red cards. Updated: the report has nine rows,
  or ten when someone is sent off. The first run failed on the old count
  of eight, and an earlier run on sampling the clock too slowly at 4×.
  `tests/input-browser.cjs` and `SKIP_FIREFOX=1 tests/focus-browser.cjs`
  passed.
- The asset token moved from `?v=2026-12-02` to `?v=2026-12-09` on every
  page (D13), since `game.js` now needs the new `logic.js`.
- The hosted checks passed after a rebuild.
- Chromium screenshots at 390×844, 320×568, and 1180×820 of the Squad tab,
  the formation sheet, the Squad tab after picking 5-3-2, a live match, and
  the report. Fixed from them: the profile labels in the sheet took the
  tile title's 15-pixel bold and ran into the bars. No sideways scroll, no
  tile overflow, and no console errors at any size.
- Balance: scratch simulations (600 to 1,600 matches a case) of the
  statistics, win rates by rating, goal kinds, the formations with the same
  players, and a side down to ten; see `docs/DECISIONS.md`.

Not verified: Safari, Firefox, or a real phone or iPad; how the longer
match (about 80 to 100 seconds at 1×) feels over many games.

### Football Cards: a dearer GOATs draft (2026-12-09)

- `node --test tests/logic.test.cjs` passed (38 tests). Updated: the GOATs
  draft costs 15,000 and every other 120-rated draft 7,500; each event's
  tier price; a duplicate event card pays at most 24% of its tier price.
- `tests/browser.cjs` passed in Chromium. Updated: the GOATs draft buttons
  read “1 draft for 15,000 coins” and “10 drafts for 150,000 coins”.
- The hosted checks passed after a rebuild.
- Chromium screenshots of the GOATs draft at 390×844 and 320×568: both
  prices fit their buttons; no sideways scroll and no console errors.

Not verified: Safari, Firefox, or a real phone or iPad.

### Football Cards: managers and tactics (2026-12-09)

- `node --test tests/logic.test.cjs` passed (39 tests). New: the managers'
  data (unique ids, a known tactic and rarity, ratings 79 to 97, at least
  seven a tactic), `tacticEdges` (each tactic in range, High Press beats
  Tiki-Taka), manager pack odds within 2.5 points of 60/28/10/2 over 6,000
  draws, a chosen tactic dearer than any, a Common starter, a plan at
  strength 0 equal to Balanced, a match built with a manager and a
  computer side's tactic (90% on Hard), and simulated effects at full
  strength against Balanced: Tiki-Taka plays over 1.6 times the passes at
  over 88% accuracy; Route One under 0.7 times the passes at under 72%,
  with more headers; Wing Play over 1.5 times the share of headed goals;
  Shoot on Sight over 1.6 times the share of long-range goals, with more
  shots; High Press beats Tiki-Taka by over 0.15 points a game (300
  matches).
- `tests/browser.cjs` passed in Chromium. New: a manager pack (ten tactic
  chips, the High Press pack's name, opening and flipping it, the coins
  paid, the card's spoken text), appointing the manager from the Squad
  tab's manager sheet (the row pressed, the button's spoken text), the
  card button opening the manager's card and Escape going back to the
  sheet, the fixture's “They play …” text, the kick-off commentary naming
  both tactics, the report's tactics line, a new squad copying the active
  one's manager, and an older save loading as version 9 with one Common
  manager for every squad. Updated: the report has eleven rows (Passes and
  Pass accuracy after Possession), or twelve when someone is sent off.
  The first run failed on an old check of save version 8 (two were
  updated).
  `tests/input-browser.cjs` and `SKIP_FIREFOX=1 tests/focus-browser.cjs`
  passed.
- The asset token moved from `?v=2026-12-09` to `?v=2026-12-09b` on every
  page (D13): a second release on the same day.
- The hosted checks passed after a rebuild.
- Chromium screenshots at 390×844, 320×568, 1180×820, and 844×390 of the
  Squad tab with its manager button, the manager sheet, the Managers pack
  source and its grid, a manager's card, a pack reveal, fixtures with the
  other side's tactic, live commentary, and the report. Fixed from them:
  at 320×568 the four pack sources ran off the screen (now two by two)
  and the manager button squeezed out the squad's name; at 844×390 the
  formation pips overlapped the pitch (this was so before this release;
  narrow landscape now hides them). No sideways scroll and no console
  errors at any size.
- Balance: scratch simulations of each tactic against Balanced (1,000
  matches each) and of every pairing of tactics (2,500 matches each); see
  `docs/DECISIONS.md`.

Not verified: Safari, Firefox, or a real phone or iPad.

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
