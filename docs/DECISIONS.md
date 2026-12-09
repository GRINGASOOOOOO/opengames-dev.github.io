# OpenGames decision record

This is the current baseline as of 2026-09-09. It records the original product
brief, implemented choices, and the user's later layout review. It is not a
claim that every quality target has been verified. See [TESTING.md](../TESTING.md)
for evidence and [GAME_DEVELOPMENT.md](GAME_DEVELOPMENT.md) for implementation.

## D01 — Product and scope

**Decision:** Small, familiar, polished 2D browser games for short sessions.
Games remain free, open source, ad-free, and available without accounts. No
analytics, tracking, artificial waiting, monetization mechanics, ratings,
popularity feeds, or unnecessary setup. Restart has no confirmation dialog.

**Reason:** The player's time and experience are the product priorities.
Fun and responsiveness outrank clever architecture. Polish existing games while
adding requested games. The original four-game milestone is not a permanent cap.
Future candidates in PLAN.md are ideas, not an instruction to build them.

## D02 — Name, promise, and voice

**Decision:** Use **OpenGames** in the interface and **OpenGames.dev** as the
project name. Game document titles follow `Game name — OpenGames`. The durable
promise is “No ads. No accounts. No tracking. Just games.” The homepage currently
uses “A little play. Zero strings.” and brief playful card descriptions.

Game screens use functional labels: “Ready”, “Play”, “Paused”, “Resume”,
“Restart”, “Game over”, and a concise result with replay. The user explicitly
removed “A little lost. A little closer…” and asked to generalize the simpler
approach to every game. Do not restore decorative game subtitles, motivational
messages, footers, or always-visible instruction blocks. Homepage warmth is
appropriate; active play should remain quiet.

AI tooling is an implementation detail, not the player-facing identity. Make
promises about the games, not speculative commercial intentions.

## D03 — Visual identity and assets

**Decision:** Warm paper background, dark ink, burnt-orange brand accents, muted
natural game colors, rounded controls, restrained borders, and original geometric
art. Use the existing four-shape brand mark and shared favicon. Use system font
stacks, with no downloaded fonts. Exact tokens and per-game colors are in the
development guide and stylesheets.

**Reason:** A coherent collection can feel polished without heavy assets. SVG,
CSS, and canvas primitives are the established approach; raster art is not a
requirement. All current code, original artwork, and synthesized sounds use the
[MIT license](../LICENSE). Record provenance and attribution for any future
compatible third-party assets. Do not copy commercial game artwork, characters,
sounds, or level designs.

## D04 — Board-first responsive shell (user review)

**Decision:** Normal game pages have a small title/back link, essential stats,
and compact actions. Difficulty, sound, and instructions live in settings.
Desktop/tablet layouts, including portrait tablets, put controls beside the
board when space allows. Phone normal mode stacks them compactly. Fit the board
and essential controls without page scrolling at the supported test sizes.

Fullscreen hides title, home navigation, and page chrome. Essential controls
float on the game surface with space reserved around playable cells. Portrait
uses top/bottom controls; landscape uses a side area. Respect safe-area insets.
Desktop/tablet have the same fullscreen option. Keep an exit button visible.
An internally scrolling settings popup is acceptable on short screens.

**Reason:** The user found the original screen overcrowded and wanted a larger,
focused game. This replaces the illustrative shell and inline difficulty layout
in PLAN.md sections 8–9. Do not interpret “overlay controls” as permission to
cover paths, cards, or targets.

## D05 — Fullscreen and settings behavior

**Decision:** Try native fullscreen after the player's action, and provide the
same CSS focus view if it is unavailable or rejected. Keep browser fullscreen
state and `.is-focused` synchronized. Native fullscreen is optional for play.

Opening settings pauses active play; closing restores its previous pause state.
Changing difficulty starts a new game. Escape closes settings first, then exits
focus, then serves as pause in normal play. Browsers may consume Escape to exit
native fullscreen directly; the fullscreenchange handler also closes settings.

**Reason:** Phone browser support varies. Fast settings toggles can coalesce
native `details` toggle events, so activation is handled synchronously. Menu
bounds are recalculated after resizing/fullscreen changes. The helper avoids a
double pause toggle when closing settings through another play control.
These are tested integration behaviors, not incidental markup to simplify away.

## D06 — Static architecture and distribution

**Decision:** HTML/CSS/vanilla JS; no build, runtime packages, game engine,
backend, API calls, CDN assets, or router. Each game has its own directory and
HTML entry. Ordinary deferred scripts support direct file playback. Share only
cross-game utilities; prefer a small amount of obvious markup duplication over
a framework. Canvas serves spatial games; DOM buttons serve cards/targets.

**Reason:** Easy inspection, remixing, offline local use, and direct static
hosting matter more than tooling uniformity. Node and Playwright are development
checks installed outside the runtime project, not a requirement to play.

The canonical [repository](https://github.com/opengames-dev/opengames-dev.github.io)
uses `main` for source links. Homepage “Open source” links there; source.html
provides GitHub file links and contribution links. Game navigation and assets
stay relative for `file://` and deployment below a path. `.nojekyll` enables
plain GitHub Pages serving. Configure a custom domain only when supplied and
configured; the brand name alone does not establish domain ownership.

## D07 — State, timing, and input

**Decision:** Each game owns rules, state, timers, rendering, and lifecycle.
Shared helpers provide UI, input mapping, audio, storage, and DPR-aware canvas
sizing (square or rectangular since D12). Separate pure logic when it enables useful rule tests; do not require
logic.js for every small DOM game.

Use requestAnimationFrame and elapsed time; preserve timing through pauses,
reset timestamps on resume, and cancel old loops on restart. Hidden pages and
loss of window focus pause active play. Resuming the page alone does not resume
the game. Game callbacks must reject input in paused/finished states.

Touch and keyboard/mouse are first-class. Add gamepad only where appropriate
(currently Labyrinth, Snake, Flap, and Blocks); avoid artificial mappings for direct-target
games. The UI must remain usable without sound or optional APIs.

## D08 — Persistence, audio, and offline limits

**Decision:** Only local preferences and scores: global sound, per-game
difficulty, and per-difficulty best scores where used. No cookies or network
storage. Storage access is fallible and defaults must allow play. Audio starts
off unless previously enabled, initializes through player gestures, and uses
tiny Web Audio effects. No music or required audio cues.

Football Cards is the one exception to “preferences and scores only”: its
collection is the game, so it saves a club (D14). Local downloaded files work offline. There is no service worker or PWA install
flow; a hosted offline revisit is not guaranteed. This intentionally defers the
future offline/PWA ideas in PLAN.md, avoiding cache invalidation complexity.

## D09 — Existing game choices worth preserving

| Game | Current choice | Reason / invariant |
| --- | --- | --- |
| Labyrinth | 7×7 / 11×11 / 17×17; randomized depth-first maze; circle start, flag exit, trail; moves and time | Connected spanning tree with reciprocal walls; endpoints readable without color alone; clock starts on a valid move. |
| Snake | 20×20; starting intervals 185 / 140 / 105 ms, 2 ms faster per fruit down to 65 ms | Fixed-step simulation; at most two queued turns; no reversals; tail cell can be entered when it vacates; filling board is a win. |
| Memory | 2×2 / 4×4 / 5×4, giving 2 / 8 / 10 pairs; 850 ms mismatch reveal | Hard replaces the plan's example 6×6 to preserve 44px targets on small phones. Block a third flip; pause mismatch resolution; symbols have names and matched checks. |
| Whac-A-Mole | 3×3 holes, 30-second rounds; 1450 / 1150 / 900 ms initial reaction windows, reduced by up to 260 ms during a round | No consecutive repeat hole, no double score on one mole, immediate replay; direct tap and numbered keys suit the mechanic. |
| Flap | Gaps 0.32 / 0.28 / 0.25 of board height; speeds 0.27 / 0.32 / 0.37 boards per second, +0.002 per point up to 40 | See D11. Hovers until the first flap; ceiling is safe, ground and posts end the run; one point per post. |
| Football Cards | See D14. Packs filtered by era and nation; 14 formations; a 90-minute match takes about a minute and a half at 1× (2×, 4×, Skip); opponents offered near your OVR | Ownership changes when a pack opens, not on reveal; no repeated card within a pack while unseen ones remain; the same person cannot appear twice in an XI. |
| Blocks | 10×20 well; starting level 1 / 3 / 6; gravity 1000 ms × 0.8^(level−1), at least 60 ms; level +1 per 10 lines | See D12. Bag of seven; wall kicks; 500 ms lock delay with up to 15 resets; 100/300/500/800 × level per clear, +1 per soft-drop row, +2 per hard-drop row. |

Labyrinth/Memory begin through interaction. Snake/Mole/Flap/Blocks use an in-board Ready/Play
state to avoid starting a timed challenge before the player is ready. Snake,
Mole, Flap, and Blocks persist best scores. All games offer Easy/Normal/Hard;
a future game without meaningful difficulty should explicitly document and
implement the shared-shell adaptation, rather than leave misleading buttons.

## D10 — Quality targets and evidence

**Decision:** Evaluate complete play, usability, appearance, accessibility,
performance, and failures, not just whether scripts load. Target near-instant
startup, smooth animation where used, and less than 500 KB per game where
practical, including shared runtime assets. The original four games were measured
below 40 KB each; this is a baseline, not a reason to sacrifice readability.

Use deterministic rule tests and browser integration where they catch real
failures. Test shared changes across every game. Layout evaluation includes
phone, portrait tablet, desktop, short landscape, fullscreen/fallback, and open
settings. Manual play and visual inspection remain necessary; automated tests
using forced clicks cannot establish natural pointer usability.

Physical Android/iOS, hardware gamepad feel, Safari, audible sound quality, and
public deployment have not all been verified. Keep limitations visible in
TESTING.md; do not convert goals or emulation passes into claims of coverage.

## D11 — Flap (added 2026-10-09)

**Decision:** A one-button flying game in the familiar “fly through the gaps”
genre, named **Flap** with original art: a round geometric orange bird, muted
green posts, pale sky, and the collection's tan ground. Square canvas; physics
in board units (gravity, flap impulse, capped fall speed) with fixed 1/240 s
steps, so scale and frame rate do not change the game. Play shows the bird
hovering; the first flap starts the posts, so starting from Restart or a
difficulty change never drops the bird before the player acts. The ceiling
is safe; ground and posts end the run.
Flap from any input: tap/click on the board, Space/Enter/↑/W, or gamepad
A / D-pad up. No D-pad, since only one action exists. Difficulty changes gap
size, speed, and how far consecutive gaps may shift; a rule test checks that a
simple autopilot clears 50 posts on every difficulty.
Best score key: `opengames:flap:best:<difficulty>`.

**Reason:** The user asked for a “flappy bird like game” in the OpenGames
style. The trademarked name, bird, and pipe artwork are not copied (D03).

## D12 — Blocks (added 2026-10-09)

**Decision:** A falling-block puzzle named **Blocks** with original styling:
rounded tiles in the collection's muted palette with a darker lower lip and a
small shine, a dotted well, and a soft ghost outline where the piece will land.
The user rejected the first flat tiles with a pale bar as not looking nice. A standard 10×20 well with the seven
four-cell shapes, dealt from shuffled bags of seven. Rotation uses simple wall
kicks. A 500 ms lock delay applies on the floor, reset by up to 15 successful
moves. Soft and hard drop are available; there is no hold piece, keeping the
controls small. Stats show Score, Lines, and a small Next canvas; best score
appears in the result message, and its key is `opengames:blocks:best:<difficulty>`.

The well is a 1:2 canvas rather than a square with empty side space, because
that gives about 28–30px cells on phones instead of about 18px. Shared changes for this:
`OG.canvasView` now sizes non-square canvases and passes `(context, width,
height)`. `OGInput` passes a `repeat` flag so held ↑ / D-pad up / gamepad up
rotate only once while held movement still repeats. Both changes are
backward-compatible with the existing callbacks. Blocks adds a fifth
on-screen Drop button, tap-to-rotate on the board, and X/Z rotation. It also
reserves extra phone height for its control row, and in portrait focus view at
600px or wider it uses the side-panel focus layout. Without that, controls
above and below would shrink the tall well.

**Reason:** The user asked to “add tetris”. “Tetris” is a closely guarded
trademark and its trade dress is protected, so the game uses a generic name and
the collection's own look (D03).

## D13 — Versioned asset URLs (added 2026-10-09)

**Decision:** Local CSS/JS references carry a shared `?v=<release date>` token,
bumped on every page whenever runtime CSS/JS changes.

**Reason:** After the shared canvas helper changed for Blocks, a browser that
had cached the old `shared/ui.js` ran it with the new Blocks script. The well
was stretched, never cleared, and smeared the falling piece. GitHub Pages
serves files with a short cache lifetime, so visitors could hit the same mix
after a deploy. A query token keeps the static, no-build approach (D06) and
still works over `file://`.

## D14 — Football Cards (added 2026-12-02)

**Decision:** A card-collecting football game. The user asked for “a football
game where there are card packs depending on era and country, and the cards are
football players that depend on the team, era, and nation.”

- **Cards.** About 2,530 cards in `players.js` (about 1,760 players from 69
  nations, 217 clubs, each with its own kit), one line per nation and era:
  name, position, club, rating, and an optional year. Ten featured nations
  (Brazil, Argentina, Germany, Italy, France, England, Spain, Netherlands,
  Portugal, Uruguay) and a World pool for everyone else, across seven eras
  (’60s, which also holds ’50s players, to ’20s). A player can have several
  versions: one per era (Beckenbauer ’60s CM, ’70s CB) and, since the career
  update, several clubs within an era (Santos and Barcelona Neymar in the
  ’10s). 516 players have more than one version, and 509 cards can evolve.
  The “more players” update roughly doubled the set and added Russia,
  Iceland, Greece, Mali, Guinea, Togo, South Africa, Iran, Saudi Arabia,
  China, and Costa Rica to the World pool. The year orders a career
  (default: the middle of the era). A move in 2025 is dated 2026 (Isak at
  Liverpool) when the earlier ’20s card uses the default year of 2025, so the
  career stays in order. A second version in the same era gets the
  club in its id, and new versions are appended, so existing card ids and
  saves never change. Rarity comes from
  the rating: Common ≤81, Rare 82–85, Epic 86–89, Legend 90+, shown by border
  colour and a symbol (● ◆ ▲ ★), not colour alone. Card stats are generated from
  position and rating with a name-seeded random source, so they are stable.
- **Packs.** The player chooses an era and a nation (each can be Any; World
  covers the non-featured nations), then Standard (5 cards, 300), Premium
  (5, 800, at least one Epic) or Legend (3, 2000, at least one Legend; disabled
  for pools without Legends). Coins come only from matches and set bonuses;
  there is no real money, timer, energy, or waiting (D01). Duplicates turn into
  coins at once. Completing an album set (one nation and era) pays a one-time
  bonus of 400.
- **Team packs, event packs, and event cards in packs (user request,
  2026-12-03).** The user asked to “add team packs and add the events to the
  packs”. The Packs tab has three sources: Nation & era (as before), Teams
  (the 59 clubs with at least twelve cards, biggest first, with an era
  filter: a Real Madrid ’00s pack holds only that club and era), and Events
  (an event pack for any event: 1,500 coins for one of its cards, a missing
  one if any, and two Rare or better cards). Ordinary packs now sometimes
  hold an event card that matches the pack's era, nation, or club: 3% of
  Standard, 10% of Premium, and 25% of Legend packs, never in place of the
  pack's guaranteed card. An event's headline card never comes from a pack;
  only its challenge pays it. The pack screen shows the event-card chance.
- **Maximum rating 110 and Mythic cards (user request, 2026-12-03).** The
  user asked to “increase the max ovr”. Base cards stay below 100; event
  boosts may now lift a card (rating and stats) up to 110, and cards of 100
  or more are a new top rarity, Mythic (❖), in a prismatic material with a
  three-digit rating layout. Hall of Fame's boost is +13 (Pelé, Maradona,
  and Messi reach 110). Opponents keep up: friendly and cup sides may field
  event cards when they aim above 90, a club whose hardest friendly would aim
  above 94 meets a Dream XI of event cards and stars, friendly and cup
  targets go up to 106, and challenge sides aim up to 108.
- **Higher ratings on more cards (user request, 2026-12-03).** The user asked
  to “increase the ovr of more cards”. Each event now has twelve cards (300
  in all; Hall of Fame's four extra cards are the best players no other event
  took), and boosts rose to +9 or more (+12 for Kings of the Era and +17 for
  Wonderkids), with a floor so that every event's best card reaches at least
  101. Every event card is now rated 93 or more, and 177 are Mythic. The
  extra cards are picked in a second pass after the original eight, and each
  event's headline is the best of its original eight, so cards already in a
  club keep their ids and no challenge prize changes. Base cards keep their
  real-world ratings (all below 100). Mythic duplicates pay 1,000 coins and 300
  essence.
- **More events (user request, 2026-12-03).** The user asked to “add more
  events”. Twenty-five more (fifty in all, 600 event cards), in two new
  groups and the old ones: nine big clubs (each card is that player's
  version at the club), five eras from the ’80s to the ’20s (Golden Oldies
  moved into the Eras group), six regions beyond the ten big nations
  (Africa, Asia and Australia, the Nordic countries, Scotland, Wales and
  Ireland, the east of Europe, and the rest of the Americas), Number 10s,
  and four play styles: Speed Demons (pace), Street Magic (dribbling),
  Powerhouses (physical), and Globetrotters (three or more clubs). They pick
  in a second wave, after every first-wave event has its twelve, so no card
  a club already owns changes; their boosts are +14 to +16 under the same
  101 floor. New objectives ask for three players from a club, five from
  an era, three from a region (five from anywhere in the Americas), or
  players from six nations. The Packs tab's event chooser now picks a
  group first, then an event, and chip rows keep their scroll and keep the
  chosen chip in view. Three new finishes: carbon weave, sparkle, and
  club stripes (bars in the club's colours).
- **Each event dynamic and unique (user request, 2026-12-07).** The user
  asked to “make each event more dynamic and unique”. Before this, every
  event had the same pages and the same challenge (beat a side three above
  your rating), told apart only by colours, an icon, and a card finish.
  Two things now set each one apart. First, a **challenge twist**: a start
  and a goal. The start is one of thirteen: a full 90 minutes, a goal down
  from kick-off, 0–1 with 30 minutes left, 0–2 at half-time, 0–3 at
  half-time with a draw going to penalties (Anfield Nights, after
  Istanbul), 0–1 with ten minutes left (Red Devils, after 1999), 1–0 up
  with 30 left, the second half only, 1–1 with 20 left, the last 15
  minutes, a knockout tie, golden goal, or straight to penalties. The goal
  is a win plus one more thing: by two, without conceding, 1–0, three
  goals, a header, a long-range goal, a goal on the break, a winner after
  80 minutes, two scorers, a brace, two assists, scorers from two eras or
  two nations, a shootout with no misses or with a save from your keeper,
  or a goal from a kind of player that fits the event (a Brazilian for
  Samba Stars, a Ballon d’Or winner for Ballon d’Or Stars, a Dead Ball
  player for Free-Kick Kings). No two events share a twist. A win that
  misses the goal leaves the challenge open, and the full-time summary
  says what was needed. The setup is shown on each event tile, on the
  featured event, on the event page, as a banner at kick-off, and in the
  match's stage line. The event page also counts how many of the XI fit
  when the goal names a kind of player, and names the play styles that
  help a header, a long-range goal, a goal on the break, or a shootout
  (Aerial and Crosser for a header). A hard twist faces a weaker side: a
  per-event table (`twistEdges`) moves its opponent's target from three
  above the club, and the target's floor dropped from 84 to 78 so hard
  twists stay winnable for weaker clubs. The table comes from simulated
  matches: for a 96-rated club that fields players who fit or help (the
  event's own cards fit 70 of the 73 player goals), each twist is met in
  17–38% of tries, median 23%, about as often as that club beat the old
  challenge (19%). Some first picks proved too rare at any strength (a
  1–0 win over 90 minutes or a free-kick goal about 3%, a header within
  the last 30 minutes 6%), so those events got other twists, and a
  “stronger XI” start was dropped because its promise no longer held once
  every edge was measured. Second, a **scene** for every event: one of
  28 moving backdrops in the event's colours (confetti, ticker tape,
  snow, autumn leaves, rain, falling digits, rising embers, bubbles,
  flare smoke, floating icons, stars, sparkles, speed lines, clouds,
  waves, aurora, sun rays, floodlights, a disco ball, radar rings,
  fireworks, pop-art rings, an equaliser, old film, a CRT, a synth grid,
  lightning, and chalk tactics), laid out from the event's id so events
  that share a kind still differ. It fills the event page's header, the
  draft panel, and the featured event; the 113 tiles show a still frame
  that moves on hover or focus. Scenes are CSS and inline SVG only,
  animate only transforms and opacity where they can, keep running across
  re-renders, and stop under reduced motion (falling and rising bits are
  then spread over the scene). An event page or draft that has just
  opened makes an entrance (emblem pop, title slide, scene fade) once, not
  on every re-render.
- **Super events and Cosmic cards (user request, 2026-12-08).** The user
  asked to “add 3 super events with REALLY challenging challenges and games
  but in the end reward super good players that have higher ovr than the
  max ovr”. Three Super events head the Events screen in their own group:
  Immortals (Cruyff, Maradona, Pelé), Titans (Mbappé, Cristiano Ronaldo,
  Messi), and Guardians (Maldini, Beckenbauer, Yashin). A new rarity above
  Galactic, Cosmic (✺, 121–130), holds only their nine cards: each event
  pays 123, 126, then 130, so the maximum rating is now 130, while every
  regular event card still stops at 120 (`eventMax`). Cosmic cards come
  only from winning rounds, never from packs, drafts, the market, or
  opponents, and they cannot be bought, sold, dissolved, or evolved.
  Each Super event first has three hard objectives (a cup won on Hard, a
  win by four on Hard, five clean sheets on Hard, a hat-trick or a
  shootout won on Hard, a win on Hard with an XI of 112 or more, or five
  or eight event challenges won), each paying 2,000 coins instead of a
  card. Then come three rounds, always on Hard and in order, each with its
  own twist. Immortals: win from 1–1 at 70′, score three over 90
  minutes, win from a goal down. Titans: win a knockout tie, win the
  second half with two scorers, win with a brace. Guardians: concede
  nothing from 1–1 at 70′, then over a second half, then over 90 minutes.
  Round wins pay 2,500, 5,000, and 10,000 coins with the card, and a lost
  or missed round can be played again. The side is the strongest cards in
  the game plus the event's Cosmic cards up to that round's prize, which
  always plays. Its target is the club's rating plus three plus a
  per-round edge (`superEdges`), never below −3, so on paper the side is
  never weaker than the club, and Hard adds two more on the pitch. Each
  round also has a floor (110, 114, 118), so a weaker club meets a side
  far above it. Regular cards stop at 120, so a side that falls short of
  its target plays as if rated at it (`lift`, added on the pitch like
  Hard's boost). The edges come from simulated matches (400 per round, a
  4-3-3 club of the given rating, on Hard): at 116, the first rounds are
  won in 15–20% of tries, the second in 7–10%, and the third in 2–5%
  (Immortals' comeback is the hardest, at about 2%); at 112, the third
  rounds fall to 0–3%; at 120, they rise to 7–9%. Three first picks
  (golden goal, holding a 1–0 lead, and a shootout with no misses and a
  save) were dropped because they hardly depended on the opponent: they
  were won in 20–32% of tries even against the strongest possible side.
  Super events get their own look: a nebula scene, prismatic tile borders,
  a page that lists the three rounds with their prizes, a “ROUND N”
  banner at kick-off, and Cosmic cards with a prismatic frame, a rainbow
  rating, and a drifting nebula (still under reduced motion). The save
  keeps each Super event's round (`r`, 0–3).
- **Start screen and accounts (user request, 2026-12-08).** The user asked
  for “a main loading screen where I can make another account”. An account
  here is a local profile, not a sign-up: a name and its own club, with no
  email, password, or server, so the collection's “no accounts” promise
  (no sign-in is ever needed) still holds. Every launch opens a start screen
  over the board: a night stadium, a fan of three Cosmic cards, the title,
  and a loading bar with steps and a tip (about 1.3 seconds; 0.25 under
  reduced motion; it waits up to 3 seconds for a host page's copy). Then
  it lists the accounts, each with its club's badge, name, level, rating,
  coins, and when it was last played; the one last played is marked and
  first in focus. “New account” asks for a name (up to 16 characters),
  shows the club “<Name> FC” with a badge that can be shuffled, and starts
  a new club with 1,000 coins and a starter XI. “Manage accounts” renames
  or deletes (a second tap confirms; the last account cannot be deleted).
  Up to six accounts. The Club tab's “Switch account” leads back; it is
  not in settings, because one more button in that menu crashed headless
  Chromium on entering fullscreen at 320×568 in the focus test.
  The club saved before accounts becomes the first account, “Player 1”,
  under the same key, so nothing is lost. Each other account's club is
  `opengames:football-cards:save:<id>` (eight letters and digits); the list
  is `opengames:football-cards:accounts` (names, summaries, and deleted
  ids, so a deletion on one device is not undone by another's copy) and
  the account in play is `opengames:football-cards:active`. The
  `football-cards:saved` event now carries `{ account, text, accounts }`;
  a host page answers with `football-cards:remote-save` and
  `{ account, save, accounts }`, and is told of a switch
  (`football-cards:account`) and a deletion (`football-cards:account-deleted`).
  Lists merge; the newer club wins. The hosted claude.ai copy keeps one
  private per-viewer document per club (the first club keeps the original
  document) and one for the list, and deletes a club's document with it.
- **Harder event objectives, three events at a time (user request,
  2026-12-08).** The user found regular event objectives too easy: “the
  moment I win like 2 games I'm already getting bombarded by 20 event
  cards”. The cause was that every match counted towards all 113 regular
  events at once, and many objectives needed one result (“Win by two
  goals”, “Keep a clean sheet”). Simulated friendlies on Normal (40 new
  clubs) paid about 7 event cards after one match, 20 after three, and 96
  after ten. Three changes: (1) a club joins up to three regular events
  (`eventSlots`), and only their objectives count; an event leaves its slot
  once its three objectives are done, and leaving early keeps its
  progress. The Events screen shows the three slots, a Joined tag on
  tiles, and Join, Leave, or Swap out on an event's page. Super events
  need no slot. (2) Goals are higher: a feat is repeated three times
  (twice for rare ones: hat-tricks, 1–0 wins, shootouts, comebacks, late
  winners, wins by three, four goals in a win, cups, finals, sets,
  evolutions), so “Win with five Brazilian players in your XI” is now
  “Win 3 matches with …”, and a total doubles (“Score 24 goals”). (3)
  Matches on Easy count for no regular event; the match report says so.
  With three random events joined, the same simulation (60 clubs) paid
  nothing in the first five matches, about 0.5 cards after ten and 1.6
  after twenty for a new club (rated 82), and 0.6, 1.9, and 3.5 for a club
  rated 94. With an XI that always fits the event's theme, the median
  event's three objectives take about 68 matches for a new club and 30 at
  95 (the quickest, 16 and 8). The save is now version 8: it keeps the
  joined events, and an older save keeps every objective it had
  completed under the old goal (each one's `old` goal), keeps the rest of
  its progress, and joins the three open events it is furthest along in.
- **Packs cost two and a half times as much (user request, 2026-12-08).**
  Asked straight after the harder event objectives: “make the packs more
  expensive”. Every price went up by the same factor, so the packs keep
  their order: Standard 300 → 750, Premium 800 → 2,000, Legend 2,000 →
  5,000, and an event draft 1,500 → 3,750 (3,000 → 7,500 for the
  Galactic waves; ten drafts are ten times one). Measured on match coins
  alone (60 simulated clubs, 20 friendlies each), a new club (rated 82,
  about 350 coins a match on Normal) now needs about 2 matches for a
  Standard pack, 6 for a Premium, 14 for a Legend, and 11 or 21 for a
  draft; a club rated 94 (about 640 a match) needs about 1, 3, 8, and 6
  or 12. The 1,000 starting coins still buy the first Standard pack.
  Event cards on the market are priced from their draft, so they cost
  two and a half times as much too, and the market stays no cheaper than
  drafting; regular players' market prices are unchanged. What a
  duplicate or a sale pays is unchanged: an event card's cap moved from
  60% to 24% of its draft price, the same 900 or 1,800 coins. Match, cup,
  level and achievement coins are unchanged.
- **Half the coins, harder odds (user request, 2026-12-09).** Next: “Make
  it harder to get coins and make the odds harder to get good cards”.
  Coins: every way of earning them pays half. A match's base is 125 at
  OVR 72 plus 20 a point (never under 100) and a goal adds 10, so a
  normal win over an OVR 80 side pays 285 instead of 570; cup prizes,
  club level coins (50 a level), achievements, album sets (200), a won
  event's challenge (500), an objective with no card left (150), and
  Super objectives (1,000) and rounds (1,250, 2,500, 5,000) are halved.
  Cup entry fees stay, so a semi-final exit no longer covers the fee by
  its prize alone. Free packs (every fifth level, cup wins, classic
  friendlies) and what duplicates or sales pay are unchanged; the 1,000
  starting coins still buy the first Standard pack. On match coins alone
  (the same simulation as above), a new club earns about 170 a match and
  needs about 4 matches for a Standard pack, 12 for a Premium, 29 for a
  Legend, and 22 or 44 for a draft; a club rated 94 earns about 316 and
  needs about 2, 6, 16, and 12 or 24. Odds (common/rare/epic/legend, and
  the event card chance): Standard 50/35/13/2 and 3% → 62/28/9/1 and 1%;
  Premium 12/46/34/8 and 10% → 25/48/23/4 and 5% (still at least one
  Epic); Legend 0/40/45/15 and 25% → 0/55/37/8 and 12% (still at least
  one Legend); a draft's other two cards 55/35/10 → 68/27/5. In 20,000
  simulated packs, Legend cards per pack fell from 0.10 to 0.05
  (Standard), 0.51 to 0.30 (Premium), and 1.27 to 1.15 (Legend), and the
  best card's average rating by 1.5 to 2.5. In a draft, each of the
  event's three featured players is a third as likely as each other card
  (`draftStarWeight`): with none owned, 1 draft in 9 gives one, not 3 in
  11. The tenth-draft guarantee stays, so collecting all three takes
  about 10.6 drafts instead of 9.1. The draft's i panel and the event
  page say so.
- **A dearer market (user request, 2026-12-09).** Then: “make the market
  more expensive too”. Regular players now cost two and a half times
  their first price (`marketRise`), the same rise packs got: a typical
  Common about 560 coins (was 220), Rare 920 (370), Epic 1,800 (710),
  Legend 3,450 (1,400), and the dearest, Messi 99, 9,300 (3,700); buying a
  searched player still costs 10% more, and a new list costs 375 (was
  150). Event cards are priced from their draft, so they already cost two
  and a half times as much since the pack prices went up, and are left
  there. What a card sells for, or pays as a duplicate, is unchanged for
  every card: the best Legends' value still comes from their first price
  (`basePrice`), not the new one.
- **Event drafts: pool A and pool B (user request, 2026-12-09).** The user
  asked to “make the event drafts harder to get good cards also, like make
  the odds a lot harder so that the players have to grind more”, then, while
  that was being built, proposed the design: “we add pool a and pool b, a
  pool b player is guaranteed in about 20 drafts while a pool a player is
  guaranteed in about 50”. The event's eleven draft cards, best first by
  rating, are now pool A (the three featured players), pool B (the next
  four), and the rest (the last four). A draft's event card can repeat one
  the club has (it used to be a missing one while any were left). Pool A
  comes in 1% of drafts (a third of a percent each), pool B in 4% (1% each),
  and the rest in 95% (about 24% each). Every 50th draft without a pool A
  player gives one the club is missing, and every 20th without a pool B
  player one of those (`draftPools`); each pool keeps its own count, and
  when both are due the pool A player comes first and the pool B player in
  the next draft. Low natural chances were chosen so the guarantees do most
  of the work, as the user described. Simulated (3,000 runs): the first
  pool B player takes about 14 drafts and the first pool A player about 40
  (61% of pool A players come from the guarantee); all four of pool B take
  about 73 drafts, all three of pool A about 139, and the whole event about
  139, against about 5, 11, and 11 with the earlier rule (a missing card
  every draft, featured players a third as likely, a guarantee every 10th
  draft). A save keeps both counts per event as `{ a, b }`; an older save's
  one count (drafts since a featured player) carries over as pool A's. A
  draft's other two cards were also made harder again: Rare 80%, Epic 17%,
  Legend 3% (was 68/27/5). The draft screen shows both counters, the i
  panel and the event page give the chances, and the event's card list
  tags each missing card Pool A or Pool B. Objectives still pay a card the
  club is missing, from any pool.
- **Drafts that may hold no event card (user request, 2026-12-09).** Next:
  “The odds aren't hard enough, I mean like make their be a chance that I
  don't even get an event card”. Only 40% of drafts now hold an event card
  (`draftEventChance`); in the rest, all three cards are Rare or better.
  Pool A and pool B shrink with it, to 0.4% and 1.6% of drafts (the same
  share of event cards as before), and one of the last four comes in 38%.
  The user's guarantees stay: a due draft always holds the event card
  from its pool, every 50th draft for pool A and every 20th for pool B.
  Simulated (3,000 runs): ten drafts give about 4 event cards (was 10);
  the first pool B player takes about 17 drafts and the first pool A
  player about 45 (was 14 and 40), so nearly every pool player now comes
  from a guarantee; the last four take about 23 drafts to collect (was 9),
  and the whole event about 146 (was 140). After a draft, the summary
  under the cards says how many event cards it held, or “No … card this
  time”; the i panel, the event page, and a loading tip say that most
  drafts hold none.
- **A more realistic match and fourteen formations (user request,
  2026-12-09).** The user asked to “make the gameplay more realistic and add
  more formation to use”. This supersedes the figures under Match detail
  and the four formations under Squad.
  - *Formations.* Ten new shapes join 4-3-3, 4-4-2, 4-2-3-1, and 3-5-2:
    4-1-4-1, 4-4-1-1, 4-3-2-1, 4-1-2-1-2 (diamond), 4-2-2-2, 4-2-4, 3-4-3,
    3-4-1-2, 5-3-2, and 5-4-1. Each has a profile of attack, midfield,
    defence, and width (1 to 5; the first three add up to 9) and a line of
    text. Midfield wins more of the ball, attack against the other side's
    defence decides how many chances come and how good they are, a light
    defence leaves room for counter-attacks, and wide shapes cross for
    more headers while narrow ones play through the middle. Players still
    matter most: with the same players, the shapes earn 1.26 to 1.44
    points a game against the others (simulated, 600 matches each), mostly
    from which positions they ask for. The Squad tab's formation button
    shows a mini pitch and the profile; it opens a sheet of fourteen tiles
    (one column on a phone). Picking one moves the players and keeps the
    best XI for the shape.
  - *Match.* Shots can be blocked (a corner 42% of the time); strikers can
    be caught offside; a defender who stops a breakaway with a foul may be
    sent off; a second yellow is a red card; a sent-off player leaves the
    pitch, and a side down to ten keeps less of the ball, scores less, and
    concedes more. Booked players tackle more carefully. Corners are taken
    (a header from the taker's delivery, a short corner, or a clearance),
    a tackle or block can start a counter-attack, and players tire after
    an hour (less for physical ones), so more goals come late. Most fouls
    and corners happen off camera and are counted in the stats. Stoppage
    time is added at 45 and 90 (about 2 and 4 minutes, more after goals and
    cards), shown as 45+2′ and a board on the pitch. The report adds
    offsides and red cards; the timeline marks goals from a corner or a
    counter and shows red cards; marks drop 1.5 for a red card.
  - *Figures* (simulated, even sides, per side a match): about 12 shots,
    4.6 on target, 1.4 expected goals, 4.9 corners, 2 offsides, 10 fouls,
    1.9 yellow cards, and 3.2 saves; 2.8 goals, 0.32 penalties, and 0.09
    red cards a match. Win rates hardly moved (84 v 84: 36% each; 88 v 84:
    66%; 84 v 88: 13%). Headers rose from about 6% of goals to 12–16%, and
    breakaways from under 1% to 3–8%, so header and breakaway objectives
    come sooner. A live match at 1× takes about
    80 to 100 seconds with stoppage time.
- **A dearer GOATs draft (user request, 2026-12-09).** Next: “Can u make
  the goats draft more expensive”. The GOATs draft now costs 15,000 coins
  (150,000 for ten), double the other 120-rated drafts, through a `rise`
  on its wave. Its cards' market prices follow the draft, so a GOAT costs
  45,000 to buy (was 22,500), but a duplicate or a sale still pays what it
  did (at most 1,800 coins, from `tierCost`), so the dearer draft does not
  hand back more coins.
- **Managers and tactics (user request, 2026-12-09).** Next: “Add manager
  event packs, so basically a manager decides how a team plays, and has big
  implications on the way a team passes or shoots the ball”.
  - *Managers.* 76 managers from the 1960s on, named as factual references
    (D03): each card shows a silhouette in a suit, never a likeness, with a
    tie in the colours of the side the manager is best known for. They are
    rated 79 to 97 (15 Common, 24 Rare, 22 Epic, 15 Legend), and each plays
    one of nine tactics: Tiki-Taka, High Press, Route One, Wing Play,
    Counter-Attack, Catenaccio, Total Football, Shoot on Sight, or Joga
    Bonito. A manager plays the tactic at a strength set by their rating
    (55% at 79, 100% at 97) and lifts the side by up to +1.4. A squad with
    no manager plays Balanced. A computer side always plays the same tactic,
    picked from its name, at 55%, 75%, or 90% on Easy, Normal, or Hard.
  - *What a tactic changes.* How much of the ball a side keeps; how many
    passes it plays and how many find a teammate; how a move is built
    (patient chains of short passes, a long ball from the back, the ball out
    wide and crossed, defenders joining in, or a dribble); how many chances
    it makes and allows; the mix of headers, long shots, and breakaways and
    how good the chances are; pressing (worth most against long chains of
    passes, where a won ball springs a counter); the height of the defensive
    line (a high one is caught by runs in behind and catches more
    offsides); blocked shots; fouls given away and won; and how fast legs
    tire. At full strength against Balanced (1,000 simulated matches each,
    per side): Balanced plays about 290 passes at 83% with 50% of the ball;
    Tiki-Taka about 615 at 91% with 58%, and 71% of its goals from open
    play; Route One about 150 at 66% with 44%, 15 shots, 13% of goals
    headers, and 3.3 offsides; Wing Play 17% headers; Counter-Attack 42% of
    the ball and 25% of its goals from counters and breakaways; Catenaccio
    concedes about 1.0 a game and scores 1.1; Total Football about 445
    passes at 87%; Shoot on Sight 16 shots and 16% of its goals from long
    range; Joga Bonito about 345 passes at 85% and more free kicks won.
  - *Balance.* 2,500 simulated matches for every pairing of tactics, both
    at full strength: every tactic averages 1.33 to 1.38 points a game
    against the field, and Balanced 1.28, so any manager helps a little.
    Each has clear matchups instead: High Press beats Tiki-Taka by 0.37
    points a game (it hunts long chains of passes) and Total Football by
    0.26 (a high line), Counter-Attack beats High Press by 0.18, Joga Bonito
    beats Counter-Attack by 0.2, and so on; a manager's card lists up to two
    tactics it beats and two it loses to (`tacticEdges`).
  - *Packs.* The Packs tab has a fourth source, Managers: one manager a
    pack, 2,000 coins for any tactic or 3,000 for a chosen one, at Common
    60%, Rare 28%, Epic 10%, and Legend 2%. A duplicate pays 150, 300, 600,
    or 1,200 coins and the rarity's essence. The source lists the tactic's
    managers, collected ones in colour.
  - *Squad.* Each squad has a manager, or none; a new squad copies the
    active one's. The Squad tab has a manager button beside the squad's
    name, which opens a sheet with the tactic, bars for its effects against
    Balanced, its matchups, and the club's managers to appoint. Saves are
    version 9: a new club starts with a Common manager, and an older club
    gets one for all its squads.
  - *Match.* Between moments the ball moves the tactic's way (short passes
    to the nearest players, long balls to the strikers, out to the wings,
    defenders passing, runs with the ball), and misplaced passes and the
    other side's press give it away. The commentary names the build-up
    (“12 passes: …”, “… goes long for …”), kick-off names both tactics,
    fixtures show the other side's, and the report adds passes, pass
    accuracy, and both tactics.
- **Card face after the user's examples (user request, 2026-12-07).** The
  user sent four screenshots of cards from another football game and asked
  “can u make the cards look like these”. The layout ideas were taken; the
  art is the collection's own (D03, `AGENTS.md`). Each card is now a
  portrait card: a big rating and position at the top left, a player
  figure filling the middle, and a large upper-case name at the bottom over
  a row of flag, era, and a shield in the club's two kit colours. Play
  styles are gem badges in a dark tab on the left edge, the rarity sits in
  a hexagonal gem at the bottom, and Legend, Mythic, Galactic, and event
  cards get gold laurels down both sides and a gold frame (event colours
  in the middle of it). Backgrounds follow the card: rays behind Legend
  and better cards and Specials events (with the event's icon faint
  behind), a waving flag on Nations cards, and hanging club banners on
  Clubs cards; Common and Rare cards keep their stone and ice faces. The
  player is a faceless shaded silhouette, one of four hair shapes picked
  from the name, in a shirt of the club's kit colours and pattern: there
  are no photos, faces, real crests, or league badges, and the frame,
  laurels, gems, and figure are original CSS and SVG shapes. The
  name shrinks with its length instead of being cut. The six stat lines
  and the shirt watermark were taken off the face; stats stay in the
  detail sheet. On cards under 80 px wide the badges, laurels, and the
  flag row are hidden. The draft's featured panels show the same figure
  in place of the big shirt. This replaces the face layout of “Card and
  squad look” below; its materials, tilt, and motion rules stay.
- **Eight more Nations and six more Eras events (user request,
  2026-12-07).** The user asked: “add more nation and era events”. An
  eighth wave of fourteen top-tier events (every card Galactic, drafts at
  3,000 coins, headlines at 120) takes the game to 113 events: Nations
  from 18 to 26, Eras from 7 to 13. Nations: Belgian Diamonds, Vatreni
  (Croatia), Danish Dynamite, Tartan Army (Scotland), White Eagles
  (Poland), Balkan Maestros (Yugoslavia and Serbia), Soviet School (the
  USSR, Russia, and Ukraine), and Czech Mates (Czechoslovakia, Czechia,
  and Slovakia). Joined countries are needed: alone, Serbia, Russia,
  Ukraine, Czechia, and Slovakia have under twelve players each, and the
  USSR's twelfth is too far below Yashin for every card to reach 110.
  Eras: Fabulous Fifties (cards dated before 1960), Swinging Sixties,
  Groovy Seventies, and three for careers that crossed two decades, each
  player at their best in either one: Mixtape (’70s and ’80s), Y2K (’90s
  and ’00s), and Then and Now (’10s and ’20s). Hungary was left out: its
  twelfth player is 13 below Puskás, too far for every card to be
  Galactic. Only 14 cards are dated before 1960, so the Fifties pick
  alone first; then the nations (no player has two), then the five eras,
  sharing out one card at a time. A player may be in one of these and an
  earlier event, as in every top-tier wave. A new objective asks for five
  players from either of two decades. Yugoslavia's event was first named
  “Balkan Brazil”, but card search reads event names, so searching
  “brazil” found Yugoslav cards; it became Balkan Maestros. Fourteen new
  icons are original drawings (a cut diamond, a checked shield, dynamite,
  a thistle, an eagle, mountains with a ball for a sun, a rocket, a chess
  knight, an old television, a target roundel, a daisy, a cassette, a
  floppy disk, an hourglass), each with its own colours and finish.
  Earlier event cards and regular cards are unchanged.
- **Six more Legends and six more Specials events (user request,
  2026-12-07).** The user asked: “Add more special and legend events”. A
  seventh wave of twelve top-tier events (every card Galactic, drafts at
  3,000 coins, headlines at 120) takes the game to 99 events: Legends from
  four to ten, Specials from 18 to 24. Legends: Treble Winners (the treble
  sides in the decades they won it, like Champions of Europe), National
  Heroes (each nation's single best card, one per nation), Club Icons (the
  best card at each club with twelve or more cards), Double Champions
  (World Cup winners at their best for a European Cup-winning side),
  Uncrowned Kings (no World Cup and no Ballon d’Or, so today's young stars
  qualify too), and The Last Dance (the
  last card of a career of three or more that peaked at 88 or more, when
  that last card is below the peak, so today's stars at their best are
  left out). Specials: Born Leaders, Sweeper Keepers, Box to Box, and
  Readers of the Game (the Leader, Sweeper Keeper, Engine, and Interceptor
  play styles), Evergreens (careers with cards in three decades), and Giant
  Killers (the smaller clubs in the big five leagues: eight cards or fewer
  in the game). Only 15 players lead and 17 careers span three decades, so
  Born Leaders and then Evergreens pick alone first, as the GOATs do, and
  the other ten share out the rest one card at a time; a player may be in
  one of those two and in one of the ten. Each event has three objectives
  from the existing kinds, its own colours and finish, and an original icon
  (three cups, a flag with a star, a crowned shield, two medals, an empty
  crown, a sunset, a flag on a summit, a keeper's glove, a box above a box,
  an eye, a fir tree, and a slingshot). The new wave picks last, so every
  earlier event card is unchanged (checked against the previous commit).
  Blurbs are short enough to show whole on the Events tiles, which clamp to
  two lines.
- **Twelve more events and better regular cards (user request,
  2026-12-07).** The user asked: “add more events and make the non event
  cards a tiny bit better”. A sixth wave of twelve events joins the 75,
  picked like the fifth (one card per event in turn, twelve times, no
  player in two of its events, every card Galactic, drafts at 3,000 coins):
  six play-style events (Fox in the Box for Poachers, Big-Game Players for
  Clutch, Hard Men for Enforcers, Crossing Masters, Twelve Yards for
  Spot-Kick takers, Ball Winners), two derbies (Derby della Capitale for
  Roma and Lazio, the Superclásico for Boca and River), three clubs (Spurs,
  Atlético, Napoli), and Eredivisie Legends under Leagues & Cups. Each has
  three objectives from the existing kinds, its own colours and finish, and
  an original icon (a fox, a stopwatch, an anvil, a corner flag and cross,
  a goal and spot, a magnet and ball, a riding spur, a striped mattress, an
  amphitheatre, a split ball, a volcano, and a windmill). Napoli picking
  before the Superclásico would give it Maradona and drop its other cards
  below 110, so the Superclásico picks first and Careca leads Napoli.
  “A tiny bit better” was read as ratings: every regular card now plays two
  above its listed rating, and each stat two higher up to 99, so the best
  reach 99 and base cards still stop below 100. The lift is applied after
  the events pick their players, and each event's boost drops by two, so
  every existing event card keeps its id, rating, stats, and play styles
  (checked against the previous version: all 900 identical). Play styles
  are settled from the listed stats before the lift, so no card gains or
  loses one. The Rare, Epic, and Legend thresholds rose by two (84, 88, 92)
  so every card keeps its rarity, and with it its pack odds, essence, and
  sale value: a pack's cards come out two higher, not just relabelled.
  Opponents use the same cards, so friendlies stay as even as before; event
  cards are two closer, and match coins, set by the opponent's rating, rise
  a little as a club's rating does. The draft rail's tab names now use the
  tab's full width, with the emblem beside the count tag, so names break
  only between words.
- **Event drafts (user request, 2026-12-07).** The user sent two
  screenshots of draft screens from another football game and asked: “Can u
  make the event drafts look like these for example”. The Packs tab's event
  packs are now event drafts, with the layout ideas from those screens and
  this game's own art. A rail of the group's event tabs (upright beside the
  stage on boards 600 px wide or more, a strip above it on smaller ones),
  each with its emblem and a tag (Hot for the featured event, Complete, or
  cards collected). A big italic title (“Hall of Fame draft”), an i button
  for what a draft holds, and a More button that jumps to the event's cards.
  Three tall panels for the event's featured players (its three best after
  the challenge card): name, a large Overall rating, the player's kit
  standing in for a photo, and their card in front. The stage takes the
  event's colours, darkened so white text reads on every event, with
  diagonal bands and small stars. Two counter rows and two big buttons sit
  under the panels: 1 draft and 10 drafts. No photos, logos, fonts, or
  icons from the other game are used.
  - A draft is the old event pack (one event card you are missing, two Rare
    or better; same prices). New rule: every tenth draft of an event
    without a featured player gives one you are missing; the count
    restarts whenever a featured player comes up, and stops mattering once
    all three are yours. Counts are kept per event in `save.drafts` (no
    version change; older saves start at zero).
  - Ten drafts cost ten times one, with no discount, and open thirty cards
    at once, smaller and dealt faster, best last. Reveal all turns any
    opening within about two seconds.
  - Fixed on the way: “Again” after an event opening showed and checked the
    base price (1,500) even for 3,000-coin events.
  - On the event page, the button is now “Draft · price”.
- **More coins from matches (user request, 2026-12-07).** The user asked:
  “increase the amounts of coins won during a match”. Match coins roughly
  double. The base is now 250 at opponent OVR 72, plus 40 a point, with a
  floor of 200 (was 120, plus 20 a point, floor 100). Each goal is now worth
  25 (was 10). Results still pay a share of the base (win all, draw 45%,
  loss 20%), and difficulty still scales it (easy ×0.8, hard ×1.3). A normal
  win over an OVR 80 side now pays 570 (was 280), a draw 255 (was 125), and
  a loss 115 (was 55), before goals. Cup prizes, event and achievement
  rewards, club level rewards, pack prices, and market prices are
  unchanged, so a won match buys about two Standard packs instead of one.
- **Squad picker search and filters (user request, 2026-12-06).** The user
  asked: “Add a search bar and filter to the squad builder”. The sheet that
  opens from a squad slot now has a search box (name, club, nation, or
  event; every word must match, case and accents ignored), a position row
  (Fits, All, GK, DEF, MID, ATT; Fits is the old “Natural fits” toggle and
  stays the default), rarity and era lists, an Event cards toggle, and a
  sort list (best in this slot, highest OVR, name, newest). A count shows
  how many players match, and Clear resets the search and every filter.
  Position and search start fresh for each slot; rarity, era, events, and
  sort stay for the session, so a whole XI can be picked from, say, event
  cards. The rules are in `squadChoices` and `cardMatches` in logic.js
  (the Market's search uses `cardMatches` too, so it also takes several
  words now). Typing updates the list in place, so the box keeps focus.
  The search box stays at the top while the list scrolls; the filters
  scroll away with it. On boards under 430 px tall (landscape phones, small
  portrait phones) the filters fold behind a Filters button with a count of
  those on, so players show without scrolling. Fields use 16 px text so
  phones do not zoom in on focus.
- **3D look (user request, 2026-12-06).** The user asked: “can u add like a
  3d vibe to the game”. Matches are filmed through a perspective camera
  (canvas 2D, no WebGL): from the side when the pitch area is wide, from
  behind the club's goal when it is tall. The camera tilts, and the pitch
  stretches up to about 100 m deep, so the pitch fills the canvas. Mown
  stripes converge into the distance, and the lines, arcs, and spots are
  projected. Goals are 3D frames with sloping nets, ad boards in both teams'
  colours stand behind the far touchline and goal lines, and terraces and
  two floodlight towers rise behind them. Players are standing figures
  (legs, a shirt lit from one side, shorts and a head in the trim colour,
  no faces or skin tones), larger when nearer, drawn far to near with
  ground shadows. The ball lifts on longer passes and finishes a shot at the
  shot's height (low for goals, over the bar or wide for misses), with a
  shadow on the grass. The camera drifts a little after the ball, except
  with reduced motion. The shootout recedes to a vanishing point below the
  crossbar, with converging grass, a goal area in perspective, a net that
  runs back and slopes, boards behind, and shadows for the keeper and ball.
  The squad pitch is a CSS 3D plane tilted back from its near edge inside a
  floodlit bowl, with boards in the club's colours and a goal at the far
  end. The players are placed by the same perspective in CSS (calc with
  container units), so far players sit higher, closer together, and smaller.
  Each button keeps its full size (at least 44 px) for tapping, and nearer
  players stack in front. The pitch isolates that stacking (`isolation:
  isolate`): on the user's iPad the players showed through the player picker,
  because Safari did not keep their z-index inside the pitch as Chromium
  does. The card reveal is isolated the same way. The pitch's flex basis is now explicit, because a
  height reached only through min-height read as zero to container units.
  Packs are thin 3D boxes (art, foil back, two edges) that turn slowly.
  Face-down cards are dealt in one after another. A player's card spins in
  when the sheet opens and can be dragged round to its back; it settles on
  its front, and spinning is decorative (no information is on the back).
  Cards tilt further under a mouse and press in under a finger. Event
  tiles, fixtures, and pack types tilt under a mouse, and plain, primary,
  and Lab buttons have a pressable edge. With reduced motion the pack holds
  still at an angle, and nothing deals in, spins, drifts, or tilts.
- **Packs and events look (user request, 2026-12-06).** The user asked to
  “make the packs and event screen look better and cooler too”. Packs: the
  pack now floats on a dark spotlight stage (light rays, a few twinkling
  stars, a glow in the pack's colours, purple for Premium, gold for Legend)
  with a foil shine sweeping across it, crimped ends, and a foil frame for
  Premium, Legend, and event packs; the era label sits on a dark plate so it
  reads on white kits. Beside it: what kind of pack it is, the players
  collected so far as a bar, and the chance per card of each rarity as a
  stacked bar (also given as text to screen readers). The three pack types
  are cards with their own colours and coin prices, and Open is a large green
  button. Opening a pack uses the same dark stage. Events: a floodlit header
  with events won, event cards collected, and challenges ready; a featured
  event (a challenge that is ready, else the one furthest along, else one
  that changes daily); chips that jump to each group with its won count; and
  poster tiles in each event's colours with a large faded emblem, the card
  boost, a two-line summary, objective steps, the card count, and a status
  (Won, Ready, or objectives done). An event's page has a banner with the
  collection bar, objectives as a numbered path, and a challenge panel
  showing the reward card (a dark outline until won). Cards still missing
  from any event are dark, in the event's colours, with the challenge card
  framed in gold. With reduced motion, nothing floats, shines, or pulses.
- **Club page, achievements, and motion (user request, 2026-12-06).** After
  match detail, the user explained: “i meant the entire game like make it
  more dynamic and cool and detailed.” A Club tab, now the first tab and the
  landing view, shows the club's own badge (five shapes, five patterns, six
  emblems, and two of thirteen colours, with initials from the club name: all
  original geometric art, no real crest) and its name (up to 24 characters),
  edited in a Club badge sheet; a club level with an XP bar; the last five
  results; the record (played, won, drawn, lost, win rate, goals, clean
  sheets, biggest win, trophies, events, packs); the trophy cabinet; the best
  player, top scorer, most assists, and most games; collection rings; and 35
  achievements in five groups (Matches, Cups & events, Collection, Market &
  Lab, Squad), each paying 100 to 5,000 coins once claimed (41,250 in all).
  Club XP comes only at full time (20 a game, 20 more a win, 3 a goal, 150 a
  cup, 200 an event), so a level-up never changes coins in the middle of a
  purchase; level n + 1 needs 100 + 50(n − 1) more XP, pays 100 coins a level,
  and every fifth level adds a Premium pack. An older save starts at the level
  it has earned without back pay, but can claim the achievements it already
  meets. Motion and detail across the game: tabs gain icons, a new view slides
  in, the coins stat shows a floating +/− chip, short toasts announce
  level-ups, claims, and achievements newly ready, and the Club tab carries a
  dot (and says so in its accessible name) while something is ready to claim.
  The Squad tab shows attack, midfield, defence, and goalkeeper ratings as
  bars, and a card's detail sheet draws its six stats as a hexagon. With
  reduced motion, nothing slides, floats, pulses, or shines, and the coins
  text always shows the exact amount at once.
- **Maximum rating 120, Galactic cards, and five named events (user
  request, 2026-12-05).** The user asked to “increase the max ovr and add
  these events: hero's of the brasileirão, World Cup warriors, Italian
  chefs, champions of Europe and stars of the non top 5 leagues”. Ratings
  and stats now run up to 120, and cards of 110 or more are a new top
  rarity, Galactic (✦): a gold and starlight glow, a shimmer round the
  frame, and twinkling stars over any event's own colours (duplicates pay
  2,500 coins and 600 essence). Hall of Fame's boost is +23 (Pelé, Maradona,
  and Messi reach 120) and Kings of the Era's +17; every other earlier
  event card keeps its id and rating. The five new events form a third
  wave, the top tier, with every headline at 120 and every card Galactic
  (boosts +23 to +27): World Cup Warriors (squad members of the winning
  sides, from 1950 to 2022, typed in as a list and checked against the
  cards; each card is the player's best version from a decade they won it
  in, or the nearest one, as for Zoff in 1982), Champions of Europe (the
  clubs that won the European Cup or Champions League, in the decades they
  won it), Heroes of the Brasileirão (versions at Brazilian clubs), Italian
  Chefs (Italian midfielders and forwards; a checked-tablecloth finish),
  and Stars Beyond the Top 5 (versions at clubs outside the English,
  Spanish, Italian, German, and French leagues). Unlike earlier waves, the
  third may bring back players from earlier events, since a World Cup
  event without the greats would be odd, but no player is in two of its
  five events. It picks one card per event in turn, so the greats are
  shared out: Maradona leads World Cup Warriors, Messi Champions of Europe,
  and Pelé the Brasileirão. Italian Chefs sits in Nations; the other four
  form a new Leagues & Cups group. Long names get a short card ribbon
  (“Brasileirão Heroes”, “Beyond the Top 5”). New objectives count World
  Cup winners, players from European Cup-winning sides, players from
  Brazilian clubs, and players from beyond the top 5 leagues. Their event
  packs cost 3,000. To keep up, friendly and cup sides now aim up to 116 and
  challenge sides up to 118, and a challenge side now always fields the
  event's headline but plays the event's other cards only while they are
  within six of its target (now four; see “GOATs”); without that, a club rated 100 won a Hall of
  Fame challenge about 2% of the time in a simulation (about 20% now, close
  to the 24% before). Three-digit stats get a tighter stat row so 120 fits.
- **GOATs, Ballon d’Or Stars, Modern Stars, Magicians, and six more
  (user request, 2026-12-05).** The user asked to “add these events: goats,
  modern stars, ballandor stars, magicians ect...”. The “etc.” was read as
  more events of the same kind, so the four named ones came with a Legends
  event for each of the five big leagues and Free-Kick Kings: ten events in
  a fourth wave, rated like the third (every headline at 120, every card
  Galactic, packs at 3,000). GOATs (Legends) is the best player at each of
  the ten positions plus the two best of the rest (Cruyff and Cristiano
  Ronaldo), all at 120; since all twelve tie, the event names its headline,
  Pelé. Ballon d’Or Stars (Legends) holds winners of the award from 1956 to
  2025, typed in as a list by decade and checked against the cards, each in
  the version from the decade they won it, as for World Cup Warriors.
  Modern Stars (Eras) is the 2020s. Magicians (Specials) ranks midfielders
  and forwards rated 87 or more by dribbling, counted twice, plus passing.
  Free-Kick Kings (Specials) takes a typed list of dead-ball specialists in
  order, the specialists (Juninho, Beckham, Pirlo, Zico) first and the
  superstars last. Premier League, LaLiga, Serie A, Bundesliga, and Ligue 1
  Legends (Leagues & Cups) take each player's version at a club in that
  league; the top 5 club list is now split by league. The GOATs pick
  alone first, then the other nine share players out one per round as the
  third wave does, and may bring back players from earlier events, so
  Messi leads Ballon d’Or Stars, Maradona Magicians, Cristiano Ronaldo
  LaLiga, and Platini Serie A. New objectives count Ballon d’Or winners and
  players from one league's clubs. A challenge side now plays the event's
  other cards only within four of its target (was six), so a strong club
  does not meet eleven 120-rated GOATs; in a simulation a club of 111 wins
  a GOATs challenge about 16% of the time (6% with the old rule). All 660
  earlier event cards keep their ids, ratings, and headlines.
- **Tricksters, Kings of the Air, Long-Range Snipers, and seven club
  events (user request, 2026-12-06).** The user asked to “add more events”.
  Ten more came in a fifth wave (75 events, 900 event cards), rated like the
  third and fourth (every headline at 120, every card Galactic, packs at
  3,000) and picked after them, so all 780 earlier event cards keep their
  ids, ratings, and headlines. Three Specials follow the new play styles:
  Tricksters holds players with the Trickster style, best at it first;
  Kings of the Air the Aerial style; Long-Range Snipers the Long Range
  style. Seven Clubs events take the best versions of players at El
  Clásico (Real Madrid and Barcelona), Chelsea, Arsenal, Manchester City,
  PSG, Borussia Dortmund, and Portugal's big three (Benfica, Porto, and
  Sporting CP). Like the third wave, the ten share players out one per
  round and may bring back players from earlier events (Messi heads El
  Clásico, Henry Arsenal, Haaland City). New objectives count headers,
  long-range goals, free kicks and penalties won in shooting range, and
  wins with a number of players of one play style in the XI. Each has an
  original icon (two curling arrows round a ball, a ball over rising
  chevrons, a crosshair, two facing shields, a bridge, a clock face, a
  worker bee, a stadium bowl, a stepped terrace, and three towers) and its
  own colours and finish; none is a club crest.
- **Older event cards raised (user request, 2026-12-05).** The user asked
  to “increase the ratings of some of the older cards”. Base cards from
  older eras are not rated lower than modern ones (the ’60s have the best
  top ten), so this was read as the event cards from before the five
  top-tier events. Every earlier event's best card now reaches 110
  (Galactic) instead of 101, and the rest of its cards rise by the same
  amount (+9 for most events, +7 or +8 for the few whose best card was
  already above 101). Every event card is now 102 or more: 440 Mythic and
  220 Galactic. Hall of Fame, Kings of the Era, and the third wave were
  already above that and are unchanged, as are all ids, headlines, pack
  prices, and objectives. Challenge sides already play only event cards
  near their target, so a club of 95 still wins an older challenge about
  20 to 40% of the time in a simulation.
- **Transfer market (user requests, 2026-12-05 and 2026-12-06).** The user
  asked for “a market system (including event cards)”, then for “more
  players to the market”, and then to “remake the market, instead of bids,
  just make it so that I can buy and sell them directly”. A Market tab,
  after Packs, lists 24 players for sale (was twelve): six event cards and
  eighteen others, mostly Rare and Epic, each at 80% to 105% of its price
  (marked “Bargain” at 88% or less). A bought player leaves the list; the
  list is redrawn after every match, or at once for 150 coins. Position
  chips (All, GK, DEF, MID, ATT) narrow the listings, the search, and the
  players you can sell; a position on its own lists its 60 best players.
  Search finds any card by player, club, nation, or event name, accents
  ignored, up to 60 results (was 30), and buys it at 110% of its price,
  never less than a listing, so the list stays worth checking. Prices: a
  base card costs the larger of 2.2 times its rarity value and 70 ×
  1.18^(rating − 75) (Commons 60–190, Rares 220–370, Epics 430–710, Legends
  880–2,650); an event card costs its event pack's price times 1.4 plus 0.08
  per rating point above 100 (2,350–9,000). Selling is direct: Sell, then a
  second tap, pays 85% of the card's value at once, from the Sell list or
  the card's sheet. This replaced a transfer list where up to five cards
  waited for bids after matches (90% to 160% of value) beside a “Sell now”
  at 75%; with bids gone, one fixed price sits between the two. A card's
  value is its rarity value, at least 30% of its price for Legends
  (400–800), and at most 60% of its event pack for event cards
  (900–1,800); duplicates from packs pay this value, so a duplicate 120
  event card pays 1,800 coins. The cheapest listing always costs more than
  a sale pays, so buying and selling cannot make coins, and selling a
  whole Standard pack returns about 260 coins on average, less than its
  300 price. Challenge prizes (each event's headline card) cannot be
  bought or sold; cards in a squad cannot be sold; a club keeps at least
  eleven cards.
- **Play styles (user requests, 2026-12-05 and 2026-12-06).** The user
  asked for “playstyles for the cards”, then to “add playstyles like
  trickster, and more”. Twenty-three original styles are worked out from
  each card's stats and position, so no card data was added: Finisher,
  Dribbler, Playmaker, Rapid, Dead Ball, Long Range, Aerial, Crosser, Ball
  Winner, Engine, Leader, Spot-Kick, Trickster, Poacher, Clutch, Enforcer,
  Interceptor, Technician, and, for keepers, Shot Stopper, Penalty Saver,
  Commander, Sweeper Keeper, and Distributor. A card keeps its three
  strongest (Legends have about three, Epics two, Rares under one, Commons
  almost none), and the named free-kick takers rank first for Dead Ball.
  Each score is capped, so a new style does not push out an older one a
  card is clearly known for (Messi stays Dribbler, Rapid, Dead Ball;
  Neymar gains Trickster). Every style is on at least 10 base cards and
  under a quarter of them. Event cards have their base card's styles as
  plus styles, with 1.6 times the effect and gold badges. Each style
  changes one thing in the match model: Finisher scores more open chances,
  Rapid breaks clear for one-on-ones, Dribbler and Playmaker keep moves
  alive, Dead Ball takes and scores more free kicks, Long Range and Aerial
  score more long shots and headers, Crosser sets up more headers, Ball
  Winner wins the ball more, Engine helps midfield after 70 minutes,
  Leader lifts a side that is behind, Spot-Kick and Penalty Saver change
  penalties (shootouts too), Shot Stopper saves more, and Commander stops
  more headers. Of the new ones, Trickster draws more fouls in shooting
  range (more free kicks and penalties), Poacher gets more of the open-play
  shots, Clutch finishes better after 80 minutes and in shootouts, Enforcer
  wins the ball more but is booked more, Interceptor cuts out longer
  moves, Technician links play and keeps the ball, Sweeper Keeper stops
  breakaways, and Distributor adds a little midfield. Card faces show the
  badges (hidden on cards under 80 pixels wide, where they would be
  unreadable); the detail sheet lists each style with what it does.
- **Match detail (user request, 2026-12-05).** The user asked to “add more
  detail to the game”. A chance is now open play, a long shot, a header from
  a cross, a breakaway, a free kick, or a penalty; fouls (nearly half with a
  yellow card), corners, and possession (counted each minute from
  midfield strength) are part of the model, and each shot has an
  expected-goals value. Commentary names the kind of chance and the taker;
  yellow cards flash on the pitch and join goals in the timeline, where goals
  are marked pen, FK, header, or long range. The full-time report adds
  expected goals, corners, fouls, yellow cards, and saves, and marks out of
  ten for your XI (6.0, up for goals, assists, saves, tackles, a clean sheet,
  and a win; down for bookings, goals conceded, and a loss). Each card keeps
  games, goals, and assists for the club, shown in its detail sheet, and the
  record adds goals for and against. Tuned in simulation (600 matches per
  level, rerun with the 23 play styles): 2.4 goals a match between sides
  rated 76, 2.8 at 86, and 3.7 at 95 (2.2, 3.0, and 3.8 before match
  detail), about 14.5 shots, 3.5 corners, 2.4 to 3.0 fouls, and 1.1 to 1.5
  yellow cards; penalties go in 70% to 85% of the time, rising with rating.
- **Named squads (user request, 2026-12-03).** The user asked to “create and
  name my own squads”. A club keeps up to twelve squads, each with a name (up
  to 24 characters, spaces trimmed and collapsed), a formation, and an XI.
  The Squad tab shows the active squad's name; tapping it opens a Squads
  sheet to create a squad (a copy of the current XI, or empty), switch,
  rename (Escape cancels), or delete one (a second tap within four seconds;
  the last squad cannot be deleted). Matches, cups, and events use the active
  squad, and its name replaces “You” on fixtures, the score bug, and the
  report. A player in any squad cannot be dissolved, and an evolution
  updates every squad that holds the card. Squads are stored by card id, so
  they never duplicate cards.
- **Squad.** Four formations (fourteen since 2026-12-09) and a Best XI button. Chemistry (0–3 per player,
  33 total) counts teammates sharing a nation (2+ / 5+), era (2+ / 5+), and club
  (1+ / 3+); an off-position player gets none and a nearby position caps it at
  2. This is what makes era and nation packs matter. OVR is the plain average
  rating; match strength uses position fit and chemistry.
- **Matches.** Four offers: three nation “Select” or era “All-Stars” sides
  picked near your OVR (difficulty shifts the target and the opponents' form),
  and one Classic side (a real nation and era, gaps filled from neighbouring
  eras) whose win reward is a free Premium pack of that nation and era. The
  model plays 90 one-minute steps; the canvas shows both formations, passes,
  the ball carrier's name, and goals, with Defend / Balanced / Attack and 1×,
  2×, 4× speed. Tuned so even sides average about 1.4 goals each and a side
  6 OVR stronger wins about 70%. Since the Play update (below), friendlies are
  one of three Play modes and the tab is labelled Play.
- **Play: cups, penalties, and special events (user request, 2026-12-02).**
  The user asked to “add special events, better the graphics and add a
  tournament mode”. The Match tab became Play, with Friendlies, Cups, and
  Events, so the board keeps five tabs.
  - *Cups.* Four cups with original names (no real tournament branding):
    Challenge Cup (seven different Select and All-Star sides near your
    level, entry 200), Era Cup (seven classic nations from an era the player
    picks, 300), Nations Trophy (seven classic nations at the era closest to
    your level, 400), and Legends Cup (the seven strongest classic sides, 800,
    needs XI OVR 85). Eight sides play two groups of four (3 points a win, 1 a
    draw; points, goal difference, goals, then draw order), the top two reach
    crossed semi-finals, then a final. The other fixtures of a round are
    simulated when the club plays its own; a club that goes out sees the rest
    played at once, so every cup has a champion. Prizes: champion, finalist,
    and semi-finalist coins (1,000 / 400 / 200 up to 3,000 / 1,200 / 600) and
    the champion's pack (Premium, or Legend for the Legends Cup); every cup
    match also pays the normal match rewards, and a won cup adds a trophy to
    the cabinet. The cup keeps the difficulty it was entered at. A match that
    is not finished (reload, Restart, difficulty change) is simply replayed,
    as in friendlies. Withdrawing needs a second tap and refunds nothing.
  - *Penalties.* A knockout match level after 90 minutes goes to a shootout:
    five kicks each, home first, then sudden death; the best finishers kick
    first. The player picks Left, Centre, or Right for the club's kicks and
    the keeper's dive for the opponent's; the computer guesses 40 / 20 / 40.
    A wrong guess is almost always a goal; a right side guess saves about 55%
    (keeper rating against finishing); a keeper staying put stops most centre
    kicks; off-target kicks are 2–16% by finishing. About 80% of kicks score.
    Auto plays the rest. A shootout win counts as a win for rewards.
  - *Special events.* Sixty-five events in seven groups (the first six came
    with the Play update; the user then asked to “add way more events”,
    later to “add more events”, and then for named ones; see “More
    events”, “Maximum rating 120”, and “GOATs”):
    Legends (Hall of Fame, Kings of the Era, GOATs, Ballon d’Or Stars),
    Leagues & Cups (World Cup Warriors, Champions of Europe, Heroes of the
    Brasileirão, Stars Beyond the Top 5, and Premier League, LaLiga, Serie
    A, Bundesliga, and Ligue 1 Legends), Positions (Golden Boot, Golden
    Gloves, Captains, Playmakers, Wing Wizards, Iron Wall, Engine Room,
    Flying Full-Backs, Number 10s), Nations (Samba Stars, Tango Masters,
    German Steel, Catenaccio, Champagne Football, Albion, Tiki-Taka, Total
    Football, Navigators, Garra Charrúa, World Stars, African Lions, Asian
    Tigers, Nordic Thunder, Celtic Spirit, Eastern Magic, Las Américas,
    Italian Chefs),
    Clubs (Los Blancos, Blaugrana, Bavarian Giants, Rossoneri, Bianconeri,
    Nerazzurri, Anfield Nights, Red Devils, Ajax School), Eras (Golden
    Oldies, ’80s Icons, ’90s Heroes, Millennium Stars, Modern Greats, Next
    Generation, Modern Stars), and Specials (Wonderkids, Derby Day, One-Club
    Heroes, Speed Demons, Street Magic, Powerhouses, Globetrotters,
    Magicians, Free-Kick Kings). Each has twelve
    boosted special cards (see “Higher ratings on more cards”) in its own
    finish and ribbon, three objectives, and a challenge match. The first six
    have hand-made finishes; the rest share one card design in their own
    colours with a holographic, striped, glowing, metal, carbon, sparkling,
    club-stripe, or checked-tablecloth (gingham) finish. Players are picked in a fixed order: Hall of
    Fame takes the eight best, and each later event skips players already
    used, so every event brings different people (Wonderkids are
    early-career versions, so they may overlap). The original six keep
    their place in that order, and later events pick in later waves, so
    event cards already in a club keep their ids (the third and fourth
    waves work differently; see “Maximum rating 120” and “GOATs”). New objective kinds count assists, goals by position or nation,
    comebacks, winners after 80 minutes, wins over stronger sides, cup
    wins, players per nation, club, or era, and reaching a cup final. Objectives
    count in every match, cup, evolution, and completed set; each completed
    objective pays one of the event's cards (300 coins if none are left).
    All three unlock the challenge against a side built around the event's
    cards; winning it pays the headline card (the best one) and 1,000 coins.
    An event pack (now 1,500 coins for three cards, 3,000 for the third
    wave; see team and event packs above) gives one of the event's cards. Nothing
    is timed: all events stay open, in line with D01's no artificial waiting.
    Event cards use their base card's nation, era, and club for chemistry,
    count as the same person in the XI, never appear in album sets or
    crafting (they do appear in packs since the event-packs update), and
    cannot be dissolved or evolved. The album has a Special
    events row with one page per event.
  - *Look.* The live match became a floodlit stadium: dark stands with a
    generated crowd, a mown pitch, players in their side's kit colours (main
    and trim; the away side switches to its second colour or a neutral one
    when the colours clash), a ball trail, a scorer banner, and confetti for
    the club's goals; a TV-style score bug with kit badges; a goal timeline;
    and a full-time report (score, scorers, possession, shots, on target, and
    player of the match as a card). The shootout is drawn from behind the
    spot with a diving keeper and kick markers. Friendlies show as fixture
    cards with both kits. Cups have original trophy drawings and a cabinet.
    Reduced motion turns confetti, rays, and kick animations off.
- **Shell adaptation.** Pause and Restart apply to a live match (pause,
  replay from kick-off) and are disabled otherwise. A difficulty change
  abandons a live match and draws new opponents. Result overlays use
  “Win 2–1” / “Draw” / “Loss” with the opponent and coins (“Win 1–1 · 4–3
  pens” after a shootout). At full time the overlay is restyled as a compact
  bar at the bottom of the board, so the match report above it stays
  visible; the pause overlay is unchanged.
- **Persistence (exception to D08).** `opengames:football-cards:save` holds a
  versioned JSON club: coins, essence, owned card ids, formation, XI, paid set
  bonuses, record, per-card XP, and `savedAt`. Version 2 added the crafting
  fields; version 3 replaced +1 evolution levels with career evolution and
  refunds the essence spent on levels; version 4 added the cup in progress
  (rivals stored as card ids, so it survives a reload; a cup that fails
  validation is dropped), trophies, and event progress; version 5 added named
  squads and the active one (an older save gets one squad, “My XI”; the
  saved formation and XI stay the active squad's working copy); version 6
  added the transfer market (the listings; listings that fail validation are
  drawn again; the transfer list that early version 6 saves kept for bids is
  dropped, and its players simply stay owned), each card's
  games, goals, and assists, and goals for and against; version 7 added the
  club's name and badge, its last ten results, claimed achievements, the
  level already paid for, and counts of clean sheets, hat-tricks, the biggest
  win, shootouts won, players bought and sold, and cards crafted and evolved;
  version 8 added the joined events and keeps objectives completed under
  the old, easier goals (see “Harder event objectives”).
  Older saves are upgraded in place, so
  an update never resets a club, and any future format change must do the
  same. It is validated on load (unknown ids, duplicate people, and bad
  numbers are dropped; an unusable save becomes a new club), and the game plays
  normally for the session when storage is unavailable. Every save is also
  announced as a `football-cards:saved` window event, and a host page may offer
  a copy it keeps elsewhere through `football-cards:remote-save`; the copy with
  the newer `savedAt` wins. The repository's pages never use these events, so
  the collection stays network-free; the hosted claude.ai copy uses them to
  keep the club in a private per-viewer store (user request: “save my progress
  when it updates”). A new club gets 1,000
  coins and a starter XI of common cards. “Reset club” in settings needs a second
  tap within four seconds, because unlike Restart (D01) it destroys collected
  progress.
- **Layout.** A DOM board, portrait (0.72) on portrait screens and landscape
  (1.32) otherwise, so phones get a tall board and desktops a wide one. The
  inside scales with container queries; on landscape boards the squad pitch is
  horizontal with controls in a side column. Slot positions are normalised to
  the pitch so 44px slots never overlap at the tested sizes; 320×568 and
  568×320 need a short internal scroll instead.
- **Crafting and evolution (user request, 2026-12-02).** A Lab tab adds
  essence (✦), earned from duplicates (10 / 25 / 60 / 150 by rarity), from
  dissolving spare cards (15 / 40 / 100 / 300), and from matches (15 win,
  8 draw, 3 loss). Crafting makes any missing card for 60 / 160 / 400 / 1,200;
  missing album cards show their price and open a Craft button. Dissolving
  needs a second tap, never touches players in the XI, and
  keeps at least 11 cards; a set bonus is paid once even if a set is broken and
  completed again.
- **Career evolution (user clarification, 2026-12-02).** The user explained
  that evolving means “Santos Neymar evolving to Barcelona Neymar”, so the
  first design (three +1 rating levels with an EVO badge) was replaced. A card
  evolves into the same player's next later version with a higher rating;
  lower versions in between are skipped (Ajax Bergkamp becomes Arsenal
  Bergkamp, not Inter), and late-career, lower-rated versions come only from
  packs or crafting. Each starter earns XP per match (1 for playing, 1 for a
  win, 2 per goal, 1 per assist). An evolution needs 4 + half the rating gap
  in XP and 2.5% of the target's craft price in essence (20 / 40 / 100 / 300),
  and cannot run if the target is already in the club. The card is replaced
  in the collection and the XI slot, and spare XP carries over, so Sporting
  Cristiano Ronaldo can climb to Manchester United and then Real Madrid.
  Squad players who are ready show a green arrow; the card detail shows the
  whole career as tappable steps. Match essence rose to 15 / 8 / 3 with the
  new costs.
- **Card and squad look (user review, 2026-12-02).** The user asked for a better
  squad and “cooler” cards, so the first pastel, era-coloured cards were
  replaced. A card's material now comes from its rarity: stone (Common), ice
  blue (Rare), holographic violet (Epic, slow shifting sheen), and gold foil
  (Legend, sweeping shine and gold rating), on an original chamfered shape.
  The era still shows on every card as a pattern, a large watermark, and a
  coloured badge, and the shirt sits in a glow of its kit colour. With a mouse,
  cards tilt and catch the light; reduced motion turns tilt, sheen, and reveal
  animations off. The squad is a floodlit pitch with penalty areas, and each
  player is a kit shirt with the rating printed like a squad number, a flag,
  and a name plate in the card's material; Epic and Legend players get a soft
  halo. These richer colours are a deliberate exception to the collection's
  muted palette (D03), limited to the cards themselves.
- **Names and art.** Player names, nations, and clubs are factual references;
  ratings are this game's opinion. Shirts are kit colours and simple patterns
  (stripes, hoops, sash) on an original shirt outline, and card players are
  faceless silhouettes, never likenesses; flags are simplified
  geometric drawings; there are no photos, likenesses, crests, or league or
  tournament branding. The pack-and-card mechanic is a common genre; the name,
  card design, and screens are the collection's own (D03).

**Reason:** The user asked for a football card-pack game built around eras and
nations. A persistent collection is the point of opening packs, so this game
saves more than other games do; the rest of the collection's promises (no
accounts, no tracking, no network, no monetisation) are unchanged.

## Maintaining this record

For a new decision, add a stable D-number, date, choice, reason, affected files
or contracts, and validation implications. For a changed decision, explain what
supersedes it and why; retain the rationale. Update the development guide and
verification record in the same change. Routine fixes that preserve a decision
do not need an invented architectural decision entry.
