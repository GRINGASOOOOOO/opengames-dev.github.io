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

Local downloaded files work offline. There is no service worker or PWA install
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

## D14 — Football Striker (added 2026-11-29)

**Decision:** A football career game named **Football Striker**, on a 640×360
(16:9) canvas as the user asked. The player creates a footballer (name, one of
18 countries, one of nine outfield positions, skin, hair, boots, foot, number)
and plays a youth season, then a professional career across ten fictional
leagues of six clubs. The user's rules are kept literally:

- **Stats grow only through mentor lessons.** Five main stats (Pace, Shot,
  Dribble, Pass, Defense) average three sub-stats each (Acceleration, Sprint
  Speed, Stamina; Shot Power, Finishing, Long Shots; Ball Control, Flair,
  Agility; Vision, Short Passing, Crossing; Tackling, Football IQ, Strength).
  Fourteen original mentors, current stars and legends, each teach two
  sub-stats through five lessons. A lesson is a short drill (sprint, endurance
  run, three shooting variants, skill-move combos, slalom, passing lanes,
  crossing, tackling, strength duel, tactics quiz). Bronze/silver/gold give
  rising gains; replaying pays only the difference to a better medal. Matches
  give XP and reputation, never stats.
- **Country decides who scouts you.** Every country has a home league or none
  and two or three linked leagues. Offers weigh ability, reputation and that
  link; reputation slowly opens other regions. Countries also give a small
  starting trait and a heritage perk.
- **Skill trees by position, country and club,** paid with skill points from
  levels (one per level, two every fifth). Trees hold skill moves, perks and
  accessories that show on the player's sprite. Club trees follow the club's
  style and refund their points on transfer.
- **Skill moves are position-restricted** with a slot limit per position.
  Learning another position (the All-Round tree) opens that position's moves,
  adds a slot, and lets you play there.

Weekly loop: two training sessions, then a match with two to four interactive
key moments chosen by position (take-ons into shots, shots, long shots, through
balls, crosses, tackles, duels); everything else is simulated. Ten weeks per
season; transfer windows at week 6–7 and season end. A call-up node adds two
internationals per season.

Original content only: mentors, clubs and leagues are fictional (real cities
and countries, invented names) so the game neither impersonates real players
nor copies club branding (D03). Text uses the collection's system font stack;
art is canvas rectangles.

**Shared-shell adaptations:** Difficulty is "Drill difficulty" and never resets
the career. Restart and R replay the current training drill without spending
another session; in menus and matches they only announce that nothing restarts.
Pause works on every screen; hidden pages and lost focus pause drills and live
matches. The board is 16:9 (`--board-ratio: 1.7778`). There is no D-pad; drills
draw their own 44+ CSS-pixel-tall controls inside the canvas where space allows.
Menus are canvas buttons with arrow-key spatial focus, Space/Enter, hover, and
touch. The name field is a real `<input>` placed over the canvas. Portrait
phones show a "turn sideways" hint, since a 640×360 screen is small there.

**Persistence (extends D08):** the career is saved after every action under
`opengames:football-striker:career` (JSON, `v: 1`), validated on load; an
invalid or unavailable save simply starts at the title screen. New careers ask
for confirmation in the canvas before replacing a save.

**Reason:** The user asked for this game and its rules directly; their request
supersedes D01's short-session guidance for this one title. Balance targets
were checked with simulated players (see TESTING.md): a new player can medal at
lesson 1, and top-tier golds need both skill and trained stats.

## D15 — Football Striker becomes an open world (added 2026-11-29, later)

**Decision:** At the user's request ("more detailed… make it open world, don't
make it just a screen"), the career hub menu is replaced by walkable cities.
This supersedes D14's weekly loop of two menu-driven training sessions; D14's
stat, tree, scouting and skill-move rules are unchanged.

- **Cities:** 19 real cities (one per country plus Barcelona), each generated
  from a fixed seed on a 108×74 tile grid of 16-unit tiles: roads with crossings
  and traffic, the stadium (in your club's colours at home), training ground,
  park with the city's landmark and a street pitch, running track and gym, shops,
  hotel, Football Museum, airport, and a beach or river where the city has one.
  Pedestrians, cars (which stop for you), boats, a departing plane, kids playing,
  joggers and fans move around. Props are y-sorted with people; the ground is
  pre-rendered once per city. Day and night follow the clock, with street lamps.
- **Moving:** arrows/WASD with Shift to run, a touch joystick on the left half,
  or click/tap a spot to walk there. Space, E or the on-screen A button talks to
  people and enters places; the nearest door or named person wins over
  passers-by. A phone (M, Tab or the HUD button) holds the existing screens plus
  a city map with taxis, a calendar, a mentor directory and help.
- **Time, energy, money, form:** hours pass only through activities (lesson
  2 h / 30 energy, squad training 2 h / 20, street football 1 h / 15, gym, food,
  taxis, flights). Sleep at home or a hotel starts the next day. Wages arrive
  with each week; wins pay a bonus. Form (0–100) moves with training and match
  ratings and slightly changes team strength and squad role. Saturday's match is
  at the home stadium by 15:00; sleeping through it plays the match without you.
- **Mentors in person:** each of the 14 mentors lives in one city at a fitting
  place (track or beach for sprinters, museum for the tactics professor…). Flights
  cost cash and hours by real distance; long flights land the next morning; the
  club pays a flight home when you cannot. Replaying a lesson for a medal you
  already have gives 10 XP instead of full XP, so travel and levels pace progress.
- **Side content:** a weekly lost-ball hunt and boot delivery per city, daily
  street football and autographs, chatting to passers-by, café food for energy,
  boot colours and a barber (cosmetic), and the museum's career history.
- **Matches:** a starting XI on the pre-match screen, live possession and shots,
  commentary, and a half-time team talk that re-rolls the second half.
- **Character:** height (Short/Average/Tall, small stat trade-offs) and a goal
  celebration named in commentary.

**Persistence:** the save becomes `v: 2` with `money`, `form`, owned `boots`
and a `world` record (city, home, day, hour, energy, position, daily flags, the
current week's quests). Version 1 saves are upgraded on load; invalid worlds are
rejected and the game starts at the title screen.

**Reason:** The user's direct instruction. The shell adaptations in D14 still
hold; pausing is still offered everywhere, while hidden pages auto-pause only
drills and live matches because walking does not spend time.

## D16 — Football Striker: real names, true 640×360 pixels, bigger trees, towns, shops and phone (added 2026-11-29, latest)

**Decision:** At the user's request ("expand the skill trees by a lot", "use
their real life names", "expand the towns", "improve the graphics, make the
game 640 x 360 pixels", "improve the phone system", "make the shops more
realistic with more options") Football Striker changes as follows. D14 and D15
rules not mentioned here still hold.

- **Real names.** The ten leagues hold real clubs (Premier League, LaLiga,
  Serie A, Bundesliga, Ligue 1, Primeira Liga, Eredivisie, Brasileirão, MLS,
  J1 League; ten clubs each) in their real home cities, with their colours and a
  playing style. Countries without a league here start at real clubs' academies.
  The 27 mentors are real legends and current stars (Henry, Drogba, Beckham,
  Haaland, Salah, van Dijk, Kane, Roberto Carlos, Xavi, Mbappé, Zidane, Pirlo,
  Maldini, Totti, Ronaldo, Bergkamp, De Bruyne, Modrić, Ronaldinho, Messi,
  Pulisic, Márquez, Okocha, Mané, Hakimi, Mitoma, Son), each based in a fitting
  city. To stay clear of impersonation and trademarks: their lines are short
  generic coaching tips (never invented quotes), portraits are rough pixel
  sketches, clubs get generic shield badges in their colours (no crests or
  logos), brands in shops are invented, teammates stay fictional, and the
  title screen, the last creation step and the phone's settings carry an
  "unofficial fan game, not affiliated with or endorsed by any player, club or
  league" notice. Because a public page with real names is the user's call, this
  version is handed over as a file and the shared artifact link keeps the
  fictional version until the user decides.
- **True 640×360.** The canvas buffer is always 640×360 (`canvas.width/height`),
  drawn with an original 5×7 pixel font (`font.js`, accents built from combining
  marks, a per-colour glyph atlas) instead of system fonts. Outside focus mode
  the page shows it at a whole-number scale (exactly 640×360 CSS px on desktop);
  focus mode and small screens scale it fluidly. CSS `image-rendering:
  pixelated` keeps edges crisp. This replaces `OG.canvasView` for this game only.
- **Skill trees.** Eight trees (`trees.js`): Moves (37 skill moves in five
  families, 1–5 stars, each star needing a lower-star move first; moves outside
  your positions' pools stay restricted until learned through All-Round), Role
  (three six-perk branches per position group plus kit), All-Round (learn
  positions, then versatility perks), Physical, Mind, Fame, Country (heritage,
  call-up, caps-gated international perks) and Club (style branches, club life;
  refunded on transfer). Two skill points a level (three every fifth level, cap
  60) and one for each first gold medal. A pannable board with drag, wheel,
  arrows and Q/E, plus a requirements panel.
- **Towns.** Cities come in three sizes (towns 4×3 blocks, cities 5×4, metros
  6×4; up to 163×99 tiles), from 89 real cities. Each holds every club stadium
  in it (shared grounds merged), a shopping street, market street, business and
  media blocks, a car showroom, sports centre, park with landmark, market square,
  residential blocks, rivers with bridges or a beach. Traffic lights control
  cars, taxis and buses that queue; walkers wear random outfits and carry
  umbrellas in rain; windows light up at night; daily weather per city.
- **Shops and life.** `shop.js` holds catalogues and rules: Pro Sport (10 boots
  with small bonuses, training gear, recovery), Atelier (tops, bottoms, shoes,
  hats, eyewear worn in the world), Lumière (watches, chains, jewellery),
  TechZone (phone tiers, audio, gadgets), AutoCity Motors (seven drivable cars),
  Prime Estates (rent or buy homes for more energy), FreshMart, a restaurant
  with the country's dishes, café, physio, barber (hair, colour, beard), bank
  (savings at 1% a week), sports agency (three agents: wage and scouting reach
  for a commission) and a TV studio (weekly interviews). Each has a drawn
  interior, categories, item grid and detail panel. Gear and worn items feed the
  same effect system as skill perks; style counts towards followers.
- **Phone.** `phone.js`: a home screen with clock, status bar, wallpaper, app
  pages, dock, badges and notification banners. Messages with reply choices
  (manager, agent, mum, captain, sponsors), Pitchgram posts and followers, News,
  Camera and Gallery, Bank, Garage, Contacts, Flights, Fitness, Weather, Scout
  and Settings, plus the existing full-screen apps. Better phones add apps.
- **Driving and home.** Your car waits at home and drives on roads, pavements
  and car parks; traffic stops for it. Home is a room screen (sleep, nap, cook,
  wardrobe, games) that changes with the home you rent or buy.

**Persistence:** the save is `v: 3`, adding `life` (followers, owned items,
outfit, phone, cars, homes, savings, agent, transactions, posts, photos,
message threads). Versions 1 and 2 upgrade: leagues are rebuilt with real clubs,
earlier rounds simulated, and points for skills that no longer exist refunded.

**Reason:** The user's direct instructions; D10's size target is stretched by
the data (see TESTING.md for the payload).
- **Later change:** D43 applies the worn boots' effect, which was shown but
  never applied; five more pairs come from legends' trees.
- **Later change:** D45 adds a ninth tree to the Skills app, Celebrate.
- **Later change:** D46 adds a second building to every training ground: the
  manager's office.

## D17 — Football Striker: a freer week and playable matches (added 2026-11-30)

**Decision:** At the user's request ("make the game more free… doesn't have to
be so planned", "train with the team more frequently instead of 1 per day",
and, marked very important, "make the matches actually playable" with a hand
drawn layout) the following changes supersede the matching parts of D15:

- **No curfew.** Activities never stop at 23:00; the clock runs past midnight
  into the next day (energy is only restored by sleep, food or treatments).
  Flights can be taken any time, including on match days.
- **Match weekend.** The week's match can be played any time on Saturday or
  Sunday. A Match button on the city screen (and on international Wednesdays)
  takes you to the stadium, flying you home first when needed. Only letting
  Sunday end without playing means the team plays without you.
- **Training as often as you like.** Squad training is open every day and can
  be repeated while energy lasts; the first session of a day gives full form
  and XP, the second 60%, later ones 40%. The gym and street football also
  repeat, with smaller rewards after the first.
- **Playable matches** (`matchplay.js`), laid out as in the user's sketch: a
  scrolling top-down pitch (halfway line, centre circle, boxes, nets, advertising
  boards), all 22 players, a fixed joystick bottom left with four arrows, PASS
  and SHOOT buttons on the right and a Skill moves column at the right edge.
  You control your own player only: PASS passes towards where you aim (or calls
  for the ball, or tackles), SHOOT is held to charge power and aimed up or down,
  and equipped skill moves beat nearby defenders for a moment (success from
  dribbling stats, fewer for higher stars). Teammates, opponents and keepers run
  on a small AI (formation shape that follows the ball, chasing, pressing,
  passing lanes, shooting range, keepers that dive and rush out; real keeper
  physics since D28). Stats, skill
  perks, gear and team ratings feed speed, passing, finishing, tackling and
  keeper reach. Throw-ins, corners and goal kicks restart play; there are no
  fouls or offside. Halves last 2.5 minutes (3¾ since D27); the half-time team talk changes the
  team's shape. Players on the bench come on at 60' or 75' with the earlier
  score simulated. "Sim to FT" and "Simulate" skip the rest. Your goals,
  assists, tackles and mistakes feed the existing match rating and career.
  Keyboard: arrows/WASD move, Shift sprints, Space or J passes, hold K shoots,
  1–5 use skill moves. This replaces D15's commentary with key-moment drills.

**Balance:** checked with a headless simulation of whole matches against equal,
weaker and stronger teams (see TESTING.md).

## D18 — Football Striker: better passing and save codes (added 2026-12-01)

**Decision:** At the user's request ("make the passing better" and "save my
game when it updates"):

- **Passing.** PASS goes to the teammate ringed on the pitch: the one best
  matching the direction you aim, weighed by how open they are, how far, and
  whether the lane is clear; with nobody that way, the best lay-off in any
  direction (never a blind ball into space). The pass is played to where the
  receiver will be (leading a runner), as a through ball into a forward's run
  when there is grass in front of them, or lofted when a defender blocks the
  lane near you (a dashed ring and LOB / THROUGH labels say which). Ground
  passes are weighted to arrive with a little pace; receivers run to meet the
  ball and take a dropping lofted pass on the chest; your own run bends to meet
  a pass to you. Defenders read passes (the nearest steps into the path, the
  marker contests the receiver); a firm pass is cut out with odds per second
  in reach, not per frame. Pass and run on for a one-two; your passes count
  towards the match rating and show on the result screen. Opposing AI shoots a
  little less eagerly and your keeper has slightly more reach, so better
  passing all round does not change match balance much (see TESTING.md).
- **Saves across updates.** The career already saved itself and upgraded old
  versions; it now also saves when the page closes. A Save code screen (title
  screen top right, or phone → Settings) shows the whole career as a text code
  to copy or save as a file, and loads a pasted code or opened file into any
  copy or version of the game, on any device: the way to carry a career
  between separate downloaded files or browsers whose storage differs.
  Loading over a career asks first; the replaced career (and the one a new
  career replaces) is kept and can be brought back. A save this version cannot
  read is kept aside, never overwritten, and the title screen says so. If the
  browser view blocks storage, the title screen and phone say to use Save code.

## D19 — Football Striker: a crossing drill and real dribbling (added 2026-12-02)

**Decision:** At the user's request ("make the crossing system in trading
better, and make the dribbling better", "trading" read as "training") the
crossing drill and the take-on drill are rebuilt as small playable scenes,
and match dribbling gains close control. They replace the earlier timing-bar crossing drill and the
arrow-sequence take-on from D14/D15. Squad training and the Beckham and De
Bruyne lessons use these drills; wingers and full-backs get crossing and
take-ons there.

- **Crossing** (lessons: 6 crosses; squad training: 1). You run the wing
  while a full-back comes across to block; cross too late and it is blocked.
  Three teammates make runs (near post, penalty spot arriving late, far post),
  shown as dashed lines, each tracked goal-side by a marker who keeps moving
  with them. Aim a ring with the arrows or a tap, then pick the delivery:
  Low (fast, cut out by anyone in its path), Whip (curls in, the default on
  Space) or Float (hangs up, but the keeper claims it in the six-yard box).
  The ring turns green, and L/W/F under it light up, when playing the next
  second forward says a teammate would beat his marker to that delivery; a
  runner arriving at pace wins it, one standing still is marked. Crossing
  accuracy, pressure from the full-back and distance set the error; the
  crossing-slows perk slows the full-back. A teammate who wins it heads or
  volleys: goal 3 points, a save or a miss 1. Squad training counts any
  chance created as success.
- **Take-on** (squad training and street football). A top-down one-on-one:
  move with the arrows or a touch stick, hold Shift or SPRINT, and use your
  equipped skill moves (buttons or 1–5). Jogging keeps the ball close;
  sprinting knocks it further ahead, which a defender can poke away. He jogs
  out, then jockeys goal-side; running straight into him usually loses it,
  while a sharp change of direction near him can wrong-foot him (agility,
  flair) and a landed skill move leaves him stunned (ball control, flair,
  stars). Get goal-side of him before help arrives (about 6 seconds) to win;
  the finish that follows gets a bonus from the move's stars, as before.
- **Match dribbling.** The ball sits in front of you in the direction you
  run (any angle, turning smoothly, quicker for agile players) instead of
  snapping to four directions. Jogging keeps it close; sprinting (full stick
  or Shift) is faster with longer touches that tackles win a little more
  often. A sharp turn with the ball near a defender can wrong-foot him, and
  standing over the ball with your back to a tackler shields it. Defenders
  do not jockey in matches: in testing it cut your shots from about 15 a
  match to about 4.

## D20 — Football Striker: saves to your Claude account on claude.ai (added 2026-12-02)

**Decision:** The user plays the single-file copies sent to them, and said
"It's still not saving directly I want it to do that": each new file started
without their career, and a save code is a manual step. The game is now also
published at the user's existing claude.ai page, built by
`tools/build-single-file.py --claude`, with `tools/claude-cloud-save.js` added.
On claude.ai that script keeps the career in the viewer's own private document
(`data/users/<id>/football-striker`, the page's `db` and `user` capabilities),
compressed, written at most every 15 seconds while it changes and at once when
the page is hidden or closed. On opening, the newer of that copy and the
browser's own save wins (the game now stamps `savedAt` on each real change);
the title screen waits up to 6 seconds for the account check and then says the
career saves automatically. Updating the page at the same address keeps the
career. Anywhere else (the site, `file://`) the script does nothing; the game
only announces saves through `football-striker:saved` events and accepts a
newer career through `football-striker:load`, so the site stays static with no
backend. The user's choice to put the real-names version on that page
replaces the earlier hold-back (it had the made-up names).

The single-file build is the only build step and is not needed for the site.
Save codes stay for moving a career anywhere else; the claude.ai page hides
"Save as file" because its viewer blocks downloads.

- **Later change:** D47 adds a second claude.ai-only file to this build,
  `tools/claude-manager-brain.js`, which lets Claude answer typed questions
  in the manager's office through the page's `sample` capability.

## D21 — Football Striker: a dribbling course for the dribbling lessons (added 2026-12-02)

**Decision:** At the user's request ("make the dribbling training better"),
the dribbling lessons (Zidane's "Silk dribbling course"; Messi's and Mitoma's
"Quick-feet course") replace the cone-gate slalom from D14 with a scrolling
course you steer up the pitch. Its sections: cone gates; poles to weave round
on the arrowed side (ball and body both); tight lanes that bend in an S, where
the ball must stay between the cones; and defenders who step across to block
the ball and tackle it when it is in reach. You steer with ←/→ (or drag, or
the pads), sprint with ↑/Shift/SPRINT and slow down with ↓/SLOW: sprinting
is quicker with longer, looser touches (wider wobble, easier tackles), slowing
gives close control and sharper turns. Changing direction sharply in front of
a defender can wrong-foot him. Ball Control sets how close and how steady the
ball stays, gate and lane widths; Agility sets turning and the cut; Acceleration
sets pace; tier raises defender speed, narrows gates and lanes and tightens the
weave. Points: gate 1, pole 1, lane 3, defender 2, up to 6 for beating par
time; medals at 50/70/86% of the maximum. The quick-feet course has more
poles and defenders, the silk course more gates and lanes.

**Amended 2026-12-14: no poles.** At the user's request ("remove the pole
part of the vision training", then "do Mitoma's and Messi's training too"),
neither course has a pole section any more, and the pole code is gone. Short
stretches of open grass take their place, so gate pairs do not come back to
back. The medal maximum now allows a seventh of the course's points for the
time bonus, instead of a fixed 3, so a clean run still earns gold on the
shorter point totals.

## D22 — Football Striker: skill school and a new shooting drill (added 2026-12-02)

**Decision:** At the user's request ("also the skill moves and shooting
training better"):

- **Skill moves** (Ronaldinho's and Okocha's lessons, "Samba school"). The
  mentor still calls eight of your moves, but each is now done against a
  defender who runs at you: enter the move's arrows, and the move happens on
  the last one. Land it while he is inside the outer ring (too early: he reads
  it; let him reach the red ring: tackled; a wrong arrow: fumbled). The gold
  ring is perfect. A pause of about a second mid-move loses the rhythm and
  starts the move again. Points are the move's worth (more stars, more points)
  times the timing (perfect 1, otherwise 0.45–0.75), plus 5% per move of
  streak; medals at 45/65/82% of a perfect run. Flair widens the rings and the
  rhythm; the skill-move window perk widens them further.
- **Shooting** (finishing, power and long-range lessons, and the shots in
  squad training and street football). You aim the ring yourself (arrows or
  drag); it sways, more as you power up and when a defender is about to close
  you down, less with Finishing or Long Shots and the aim perks. Hold PLACE,
  POWER or CHIP (or 1/2/3 then hold K, or Space twice) and let go in the green
  band. Place is accurate, power is fast but wilder and rises, a chip needs a
  softer touch and beats a keeper who has come out. Each lesson is a set of
  situations: edge of the box, angled shots (the keeper covers his near post,
  shooting across goal is harder), a one-on-one with the keeper rushing out,
  shots with a defender closing (shoot before the bar runs out), and free
  kicks over or round a wall. Scoring and medals are as before (corner
  targets, speed bonus, 3 per long-range goal, plus 1 for a chip over a
  rushing keeper); power lessons now need 6/9/12 points.

## D23 — Football Striker: a graphics pass (added 2026-12-11)

**Decision:** At the user's request ("make the graphics better"), keeping the
true 640×360 pixel art:

- **People** everywhere (city, matches, drills) get a one-pixel dark outline
  so they read against any ground. Each look, direction and step is drawn once
  into a small canvas and reused, which is also cheaper than redrawing the
  rectangles every frame.
- **City:** grass with tufts, light blades and the odd daisy; paving slabs
  with joints and a kerb along every road edge; asphalt grain, patches and
  cracks; deeper water. Buildings, trees and street furniture cast a soft
  shadow down and to the right, baked into the ground when the city is made.
  Cloud shadows drift over the city on dry days, mornings and late
  afternoons are warmer, and a soft vignette frames the view (the night
  lighting from D15 stays).
- **Matches:** a stadium round the pitch: tiered stands with aisles, a crowd
  mostly in the home side's colours with the away end behind one goal,
  swaying between two poses and jumping up when a goal goes in; floodlight
  towers, advertising boards on all sides, dugouts and corner flags. The pitch
  is mown both ways, with grain and worn goalmouths and centre spot. Players
  cast a shadow (four faint ones under floodlights); a hard-hit ball leaves a
  short streak; a goal brings confetti in the scorers' colours, a bulging net
  and a little camera shake, and a shot kicks up turf. Matches played from
  18:30 are under floodlights, with the stands in shadow. Effects are visual
  only (the match never reads them) and are skipped with reduced motion.
- **Drills and menus:** turf gets a fine grass grain.

The pitch's surround grew (margin 56 → 132 units) to hold the stands; the
pitch, its coordinates and the match rules are unchanged.

Continued on 2026-12-14 (the user said "continue"): the title screen is a
floodlit stadium at night (stars, floodlight towers with beams, a packed
crowd with camera flashes, boards, the pitch in perspective, a soft shade
behind the name); the passing drill uses the same outlined players as the
rest of the game instead of the old square markers; the tackling and
strength duels stand on a side-on training ground (sky, town, trees, boards,
a goal and cones, mown bands); the sprint stands hold a seated crowd, with a
panel behind the countdown so it stays readable.

## D24 — Football Striker: Joga Bonito replaces the arrow combos (added 2026-12-14)

**Decision:** At the user's request ("reinvent Ronaldinho's training, the one
with the arrows, and replace the arrow system"), the skill-move lesson
(Ronaldinho's and Okocha's) no longer asks for arrow sequences. It replaces
D22's skill school.

- **Joga Bonito.** On a beach court, eight defenders run at you one after
  another. Each shows how he will try to win the ball, as a badge with a
  symbol and a word, and then does it: SLIDE (low chevrons; he goes to
  ground), LUNGE (a side arrow; a leg out to one side), BLOCK (a wall; he
  stands square, arms wide) or CHARGE (a burst; shoulder dropped). You answer
  with one of four big buttons (or keys 1–4): FLICK beats a slide, CUT beats
  a lunge, NUTMEG beats a block, SPIN beats a charge. Answer as he reaches the
  gold ring: before the outer ring he reads it, past the red ring he wins the
  ball, and the wrong trick fails. Later defenders may show one tell and
  switch to their real one. Points: 100, plus 20 per star of your move, plus
  up to 50 for timing (perfect in the gold band), plus 10 per move of streak;
  medals at 45/65/82% of a perfect run. Flair and the skill-move window perk
  widen the rings; harder lessons bring faster defenders and more fakes.
- **Your moves matter.** Every skill move now counts as one of the four
  tricks (37 moves: 8 flicks, 15 cuts, 5 nutmegs, 9 spins). Each button uses
  your best known move of that kind (by stars), or a basic one, so unlocking
  better moves scores more.
- **No more arrows anywhere.** The equip list and the skill-tree move cards
  show a move's trick ("FLICK · beats a slide") instead of its arrow input.
  Move data keeps its old `combo` field, but nothing reads it.
- **Amended 2026-12-14: no more fakes.** At the user's request ("sometimes
  the defender switches the defending technique, stop that"), defenders no
  longer show one tell and switch to another. Each does exactly what his
  badge shows. Harder lessons now differ only by faster defenders. The rest
  of this entry still holds.

## D25 — Football Striker: realistic characters (added 2026-12-14)

**Decision:** At the user's request ("make the characters more realistic"),
every person in the game is redrawn in `art.js`. What each sprite is for, and
the look data behind it (`skin`, `hair`, `hairColor`, `beard`, kit,
accessories, outfit), stay as they were, so saves and callers keep working.

- **People in town and on the pitch.** Walkers are taller and better
  proportioned (about five heads tall, 25 pixels instead of 22), with sloping shoulders, arms that swing,
  knees that lift as they walk, shaded skin and cloth, ears, brows, a nose and
  a mouth. Every haircut is drawn from the front, the back and the side,
  including Fade, Twists and Quiff, which had no art before. Beards hug the
  jaw. Children are a head shorter, with shorter strides. Match players carry
  squad numbers on their backs. Labels, arrows, umbrellas and the visibility
  checks in `world.js` and `matchplay.js` moved up to suit the taller bodies.
- **Portraits** (phone contacts, mentors, the player screen) are a shaded
  32×36 painting, cached and scaled, in place of the flat block face: light
  from the upper left over a four-tone skin ramp, eyes with iris and
  highlight, a nose, lips, cheek shading, hair with depth, beards, collar and
  badge, and every hat, outfit and accessory.
- **Runners** (title, new career, shops, drills) are a jointed side-view
  figure with an eight-step run cycle (thigh, knee and toe follow real
  running curves; the body leans into the run); frame −1 stands still.
- **Keeper, wall and defender** share a jointed front-view figure: the keeper
  crouches ready and dives with both arms reaching, free-kick walls cross
  their hands, and the pressing defender lifts a knee.
- All figures are drawn once per look, pose and frame into small cached
  canvases with a soft outline, so the frame rate is unchanged. Ginger hair is
  a warmer brown-orange, because the old red read as blood in shading.

## D26 — Football Striker: every country's cities look different (added 2026-12-14)

**Decision:** At the user's request ("make the map of each country look very
different and unique"), a new `football-striker/cityart.js` (global
`StrikerCityArt`, loaded before `world.js`) holds one theme per country (18 in
all). `world.js` reads it while it lays out and paints a city.
Everything the career uses stays where it was: the block plan's anchors and
order, every door, place and spot, the walking and driving rules, lanes,
traffic lights and stop lines.

- **Ground and streets.** Each country has its own lawn colour, pavement and
  square paving, repeating across tiles. Examples: York stone in England,
  panot tiles in Spain, cobbles in Germany and Belgium, sampietrini in Italy,
  calçada in Portugal, wave mosaic pavements in Rio, klinker brick in the
  Netherlands, zellige squares in Morocco, Japanese tactile paving. Lagos,
  Dakar and Casablanca have bare earth with patches of lawn, and in Lagos and
  Dakar sand drifts onto the roads. Road markings differ: white dashes,
  American and Korean double yellow lines, Mexican yellow dashes, Japanese
  solid lines with edge lines, faded paint in West Africa, and red bike lanes
  in the Netherlands and Germany. The map's edge is a hedge, a wall or a
  railing. The minimap uses the same colours.
- **Architecture.** Roofs, walls, windows, doors and colours come from the
  theme. Examples: English brick with chimneys, Spanish and Italian stucco
  with shutters and tiled roofs, Parisian mansards, German timber framing,
  Dutch canal gables, Belgian stepped gables, bright flat roofs with water
  tanks in Brazil and Mexico, zinc roofs in West Africa, Moroccan riads,
  Japanese kawara roofs, Korean hanok eaves and apartment slabs.
- **How homes are laid out** (the residential blocks):
  - England and Belgium: terraces with back gardens.
  - The Netherlands: canal rows with a footbridge and houseboats.
  - France, Germany, Italy, Portugal, Croatia and Argentina: perimeter blocks
    around a courtyard, with ground-floor shops in some countries.
  - Spain: eixample blocks with cut corners.
  - Brazil, Mexico and Japan: dense lanes.
  - The USA: lawns, driveways and pools; New York gets brownstones and towers.
  - Nigeria and Senegal: walled compounds.
  - Morocco: a medina around a fountain square.
  - South Korea: numbered apartment slabs.
- **One special district per country** takes a block (the one residential
  block in towns), and the taxi can take you there:
  - England: a garden square.
  - Spain: a plaza mayor.
  - France: a formal garden.
  - Germany: a beer garden.
  - Italy and Croatia: a cathedral piazza.
  - Portugal: a miradouro.
  - The Netherlands: a canal flower market.
  - Belgium: the Grand-Place.
  - Brazil: a favela with a dirt pitch.
  - Argentina: Caminito.
  - The USA: downtown.
  - Mexico: the zócalo.
  - Nigeria and Senegal: a market.
  - Morocco: a souk.
  - Japan: a shrine.
  - South Korea: a hanok village.
- **Landmarks.** The park's landmark is the city's own where it has one (Big
  Ben in London, the Eiffel Tower in Paris, the Colosseum in Rome, Christ the
  Redeemer in Rio, the Statue of Liberty in New York, and so on). Otherwise it
  is what the country's towns typically have: a clock tower, a cathedral, a
  city gate, an old tower, a windmill, a church or a pagoda. Failing both, it
  is the old statue or fountain. National icons are never placed in the wrong
  city. The taxi list shows the landmark's name instead of "Park".
- **Street life.** Street trees and the country's street furniture line every
  avenue: red phone boxes, Morris columns, Litfaßsäulen, vespas, bike racks,
  frites stands, coconut stalls, taco carts, okadas, rugs and spice cones,
  vending machines, pojangmacha. Cars keep left in England and Japan. Taxis
  and buses wear local colours, such as black cabs and red buses in London,
  yellow cabs in New York and green and white taxis in Seoul.
- Cost: generating a city takes about 50 to 100 ms longer in headless
  Chromium (100 to 250 ms, against 100 to 150 ms before). Drawing a frame
  takes the same time as before (about 1 ms), because the extra props are
  cached images culled to the screen.

## D27 — Football Striker: bigger matches (added 2026-12-15)

**Decision:** At the user's request ("make the games bigger", then "I mean the
matches"), the match pitch is half as big again in each direction: 1320 × 840
(it was 880 × 560), so about two screens long and over two screens deep.
Players, the ball and the on-screen controls stay the same size. Before this,
the pitch was about half the size of a real one compared with the players,
and the 22 players crowded each other.

- **Marked to scale** (about 12.5 pixels a metre): penalty areas 206 × 504,
  six-yard boxes 69 × 230, penalty spots 138 out, a 114-pixel centre circle
  and arcs, and quarter-circle corner arcs. The goals are wider (76 pixels,
  was 66). The mowing stripes and cross-mowing are wider, and the grass has
  more grain and some wear along the touchlines. The stands, crowd, boards and
  floodlights grow with the pitch.
- **Halves last 225 seconds** (3¾ minutes, was 2½), so each half still has
  about as many attacks as before. The match clock still runs to 90'.
- **The AI uses the space.** Everyone runs about 10% faster. Ground passes go
  up to 860 pixels a second and lofted ones up to 820, so a pass can reach a
  teammate up to 700 pixels away. Through balls lead the runner further, and
  the AI's passing, shooting (from 230 out), pressing and keeper rush-out
  ranges, and its formation shifts, are scaled to the pitch. Distances that
  depend on the players' size, such as tackles, close control and pick-up
  reach, are unchanged.
- **The radar** in the top left is a little bigger (112 × 71) because it
  shows more.
- **Fix:** a keeper who claimed the ball behind his own goal line used to
  score an own goal when he kicked it. He now keeps the ball inside the
  field. In a headless test where the striker carries the ball into the net,
  this happened on 123 of 197 claims before the fix and on none after.
- **Balance**, from a headless simulation of 50 matches per row. The ratings
  are normal difficulty and stats of at least 62. "Passive" plays the ball
  away under pressure; "active" sprints at goal and swerves round defenders.

  | Your play | Before: you – them, your goals, wins | After |
  | --- | --- | --- |
  | Passive striker | 1.9 – 0.8, 1.9, 62% | 1.1 – 0.9, 1.0, 34% |
  | Active striker | 2.6 – 0.5, 2.6, 82% | 3.4 – 0.9, 3.3, 80% |
  | Passive midfielder | 2.8 – 0.4, 2.8, 86% | 2.6 – 1.2, 2.6, 66% |
  | Passive centre-back | 2.9 – 0.8, 2.7, 78% | 2.8 – 1.1, 2.8, 72% |

  A player who drives at goal scores as often as before. One who only passes
  scores less, because the box is further away. Opponents score a little more
  per match, over a longer match.
- **Cost:** building the stadium at kick-off takes about 90 to 100 ms in
  headless Chromium (was about 65 ms). A frame takes about 1.3 to 1.4 ms (was
  1.7 to 1.8 ms). The stadium images use about 35 MB of canvas memory (was
  about 19 MB).

## D28 — Football Striker: realistic goalkeepers (added 2026-12-15)

**Decision:** At the user's request ("make the goal keeper physics and
animations more realistic"), match keepers are a jointed body that moves under
physics, and saves happen where the ball meets that body. Before, a keeper was
the ordinary walking figure and saved any shot that crossed his line within a
fixed reach of him.

- **A posed body.** Hips, knees, ankles, shoulders, elbows, hands, neck and
  head are placed in 3D from a few values: crouch, sideways tilt, forward
  lean, hip height, a leg pose and an arm pose. The body is painted from those
  joints (gloves, long sleeves, hair and face on the side he looks), cached
  per rounded pose, and lies over its own shadow, cast limb by limb. While he
  runs around his area he is drawn as the usual walking figure.
- **Set and shuffle.** He takes up a spot on the line from the ball to the
  middle of his goal, further out as play comes closer, and sinks into a set
  crouch when there is danger. Once he has read a shot he shuffles across
  into its path if there is time.
- **Reaction and judgement.** He reacts after about 0.04 to 0.11 seconds
  (better keepers sooner). This is shorter than a real keeper's because shots
  here fly about half again as fast as real ones. He predicts the ball's path,
  including bounces, and the point nearest him if it is going in, but misjudges
  it by up to a few pixels (less for better keepers). Shots that are going wide
  or over are left alone.
- **Dives are ballistic.** A dive sets a sideways speed (capped by his
  spring), a jump that puts his hips at the ball's height as it arrives (a
  collapse for a low ball near him), how fast he tips over, and the angle of
  his arms, aimed from his shoulders at the ball. He stays at full stretch
  until the ball has passed, lands on his side, lies a moment and gets up.
  High balls near him are jumped for, and crosses dropping into his area are
  claimed.
- **Contact.** The ball's path each frame is tested against his gloves, arms,
  body and legs. In his own area he can catch with his hands; the chance falls
  for fast shots, for a full stretch and for a ball off the arm. Otherwise the
  ball is parried wide towards the side he dived to, tipped over the bar if it
  is high, or blocked back off his body. Slow balls are gathered.
- **With the ball.** He holds it in his gloves, walks out, then throws it to a
  free teammate (or to you if you call for it) or drops it onto his foot and
  punts it upfield. Goal kicks and back-passes are kicked, with a kick
  animation. Nobody chases or tackles a keeper who is holding the ball.
- **One-on-ones.** He rushes out and goes down at the attacker's feet. If
  that fails he is on the ground for a moment.
- **Shooting drill.** The front-on keeper now pushes off, flies along an arc
  with his lean coming on through the dive, lands, lies and gets up. The ball
  ends in his gloves, is parried round the post or over the bar, comes back
  off his body, or ripples into the net and drops. Whether a shot is saved is
  decided exactly as before, so the drill's balance and medals are unchanged.
- **Balance**, from a headless simulation of 180 matches per row, normal
  difficulty, stats of at least 62. "Passive" plays the ball away under
  pressure; "active" sprints at goal and swerves round defenders. Conversion
  is goals per shot, for your team and for theirs.

  | Your play | Before: score, conversion (us / them), wins | After |
  | --- | --- | --- |
  | Passive midfielder | 2.4 – 0.9, 15% / 12%, 72% | 2.6 – 1.0, 18% / 14%, 74% |
  | Passive striker | 1.1 – 0.8, 14% / 14%, 41% | 1.4 – 1.0, 18% / 18%, 51% |
  | Active striker | 3.5 – 0.9, 14% / 18%, 87% | 2.8 – 1.0, 11% / 20%, 79% |

  Across all rows about 16.6% of shots go in, against 14.5% before. Shots that
  beat a keeper are now mostly well-placed ones and rebounds; an active
  striker who shoots from tight angles is saved more often than before.
- **Cost:** a new pose takes about 0.4 ms to paint and is then cached; a frame
  during a dive takes about 1.2 to 1.8 ms in headless Chromium.

## D29 — Football Striker: side jobs and side games (added 2026-12-15)

**Decision:** At the user's request ("add more things to do, like more quests
games … while waiting for the weekend game"), every city has five more side
jobs and four side games for the days between matches. They are short, are
found by walking around, and pay out in XP, money, reputation, followers, form
or a small stat rise. None of them is needed to progress.

- **Side jobs**, offered afresh each week in the city you are in, alongside
  the existing lost ball and delivery:
  - *Runaway dog.* An owner near home asks you to catch their dog. It
    wanders, bolts and jinks when you come close, tires after a few seconds of
    chasing, and follows you on a lead once caught. €70, +2 reputation, 20 XP.
  - *Lost tourist.* A visitor outside the hotel asks to be walked to a sight
    at least 400 pixels away. They follow you, and ride along in your car.
    €90, +2 reputation, 15 XP.
  - *Selfie tour.* An influencer at the plaza or landmark asks for selfies at
    up to three different sights. Each selfie is +40 followers; all three add
    200 more, €60, +3 reputation and 20 XP.
  - *Run club.* The coach at the track (or the park) sets four flags and a
    finish, with a time limit. The limit is the walking distance between them
    over 138 pixels a second, plus 5 seconds. The first finish of the week
    is +3 form, €80, +2 reputation and 25 XP; later runs give 10 XP (4 after
    the first of the day) and +1 form once a day. Best times are kept per
    city. Getting in a car abandons the run.
  - *Sticker hunt.* Five collectable stickers are hidden in each city, each
    worth 10 XP; a full set adds €150 and +3 reputation. A hint shows when one
    is close.
- **Side games**, played with the drill screen and its intro, result and medal
  rules:
  - *Keepy-uppy* (freestyler by the park pitch, ball control). Touch the ball
    in your foot, thigh or head zone as it drops for 45 seconds; clean touches
    go straight up, scuffed ones drift. Headers and tricks score more, and
    every ten in a row adds 5.
  - *Crossbar challenge* (by the training pitch, long shots). Five shots: stop
    a marker across the goal, then one for height, allowing for wind. The bar
    scores 2, dead centre 3, the corner 4, a post 1.
  - *Football tennis* (beach or park court, agility). First to five against a
    local champion, one touch a side and one bounce. Moving towards the net as
    you touch plays it short, away plays it deep, and a high ball by the net
    is smashed.
  - *Quiz night* (the café, 18:00 to 23:00, football IQ). The existing quiz
    drill with a quizmaster and a cash prize on the first play of the day.
  - Each costs time and energy like other activities (half an hour or an
    hour; 0 to 12 energy). Medals give 4, 10, 16 or 24 XP, halved after the
    first play of a game on a day. The first silver and the first gold in a
    game each raise its stat by 1, so a game is worth at most +2. A medal on
    a game's first play of the day is +1 form.
- **Finding them.** A phone app, Activities, lists the side jobs with their
  progress and the side games with best scores and medals. Tapping one tracks
  it in the objective line and on the minimap. NPCs with something to offer
  wear a marker over their head ('?' for a new job, a star for a game: gold
  until played that day).
- **Reachability.** Dog spots, stickers and run flags are placed only where a
  walk from home can reach them, found by a flood fill over the walk grid.
  Run limits use walking distance, not straight lines, so walls and rivers do
  not make a run impossible.
- **Saved state.** `life.games` (plays, best score and best medal per game),
  `life.stickers` and `life.runs` are added to the career. Old saves gain them
  empty. Job progress is kept in the week's quest state as before.
  A chased dog, a tourist being escorted and a run in progress are not saved;
  they reset when you leave the city.
- **Files:** `minigames.js` (new: the three side games and their backdrops),
  `game.js` (NPCs, jobs, markers, run club, stickers, game launching and
  results), `logic.js` (`SIDE_GAMES`, `sideGame`, new career fields),
  `phone.js` (Activities app), `art.js` (a dog), and `drills.js`, which now
  exports its drawing helpers as `StrikerDrills.kit`.
- **Balance:** checked with bots that press with a timing error of 20, 50 or
  70 ms. Keepy-uppy gives gold, silver, and mostly silver; the crossbar
  challenge gives gold, silver or gold, and bronze or silver. A path-following
  bot finished every run (8 cities × 6) using 57–69% of the time allowed, and
  caught every dog (8 × 5) in 5 to 11 seconds, 1 to 4 of them chasing.

## D30 — Football Striker: two matches a week (added 2026-12-15)

**Decision:** At the user's request ("make it 2 games a week"), every week has
a midweek league match and a weekend one. This supersedes the "Match weekend"
part of D17 and the Wednesday internationals.

- **Windows.** The midweek match can be played any time on Tuesday or
  Wednesday, and the weekend match on Saturday or Sunday, from the Match button
  or the stadium as before. Letting Wednesday or Sunday end without playing
  means the team plays without you, with the usual loss of reputation and form.
  Internationals move to Thursday.
- **Four meetings, same season length.** Leagues have ten clubs, so each pair
  now meets four times (twice at each ground), as in Switzerland's ten-club
  league: 36 rounds over the same 18 weeks (20 rounds over 10 weeks in the
  under-18 league). The second pair of meetings comes in a different order.
  Keeping the weeks means wages, rent, transfer windows, international weeks
  and quests are unchanged. Matches, and so match XP, reputation, followers,
  form changes and win bonuses, come twice as often.
- **Only the weekend match ends the week.** Wages and the new week arrive after
  the weekend match, as before; the midweek match just plays that round.
- **Saved state.** A league now has `plan` (the rounds of each week:
  [midweek, weekend]), `next` (the club's next round) and results numbered by
  `round`. Saves from before keep the rounds already played, one a week, and
  the rest of the season gains a midweek round: this week's too, unless its
  Wednesday has passed. Joining a club mid-week keeps a midweek match already
  played as played.
- **Screens.** The calendar marks the midweek match on Tuesday and shows both
  of each week's matches in the season grid; the league screen lists the
  fourteen fixtures around the next one, labelled by week and Tue or Sat; the
  match intro says midweek or weekend and the matchday out of 36.
- **Files:** `logic.js` (fixtures, plan, `fixtureAt`, `weekRounds`,
  `matchSlot`, `clubResult`, upgrading old leagues), `game.js` (match
  windows, missed matches, calendar, fixtures list), `phone.js` (news and
  camp texts).
- **Later change:** D41 drops the loss of reputation and form for a match
  missed while injured or banned: you watch from the stands.

## D31 — Football Striker: a cup competition (added 2026-12-16)

**Decision:** At the user's request ("add a cup competition too"), every
season has a knockout cup alongside the league.

- **Real cups and real clubs.** Each league country plays its own cup: the FA
  Cup, Copa del Rey, Coppa Italia, DFB-Pokal, Coupe de France, Taça de
  Portugal, KNVB Cup, Copa do Brasil, U.S. Open Cup and Emperor's Cup. Sixteen
  clubs enter: the ten league clubs and six real clubs from outside the league
  (Wrexham, Sporting Gijón, Schalke 04 and so on), rated below the league so
  upsets can happen but are rare. Under-18 players play an eight-team national
  U18 cup: the six youth teams and two more academies (from the unused league
  clubs, or two real academies in countries without a league here).
- **Open draw, single ties, penalties.** Each round is drawn at random from
  the clubs left, as the FA Cup does. Ties are single matches; a draw goes
  straight to penalties (five each, then sudden death), as in the English
  League Cup and the Coupe de France, so a tie never needs a replay or extra
  time. Your team's kicks are slightly better or worse with your overall.
- **When ties are played.** Rounds are spread through the season on Thursday
  or Friday of their week, avoiding international weeks, with the final in the
  last week (weeks 2, 8, 12 and 18 in a 16-team cup). Letting Friday end
  without playing means the team plays without you (rated a little weaker),
  with the usual loss of reputation and form.
- **Squad players start.** As clubs rotate for the cup, a Bench role becomes
  Rotation for cup ties.
- **Rewards.** Getting through pays a prize that grows each round (0.3× to
  0.9× the weekly wage) in place of the win bonus, and +10 XP. Winning the
  final pays 2× the weekly wage and gives a trophy, +2 skill points, +25
  reputation and +60 XP. Cup matches count as appearances.
- **Cup-tied.** A player who has played in one club's cup and moves
  mid-season cannot play in the new club's cup, as with cup-tied players in
  real cups. Moving before playing in it enters the new club's cup for the
  rounds still to come.
- **Saved state.** `career.cup` holds the teams, rounds (week, ties, results),
  appearances and whether you are out, cup-tied or the winner. Older saves get
  a cup from the next week that is still to come, or none if the season is
  over.
- **Screens.** A Cup app on the phone and a cup screen (also from the league
  screen) show the bracket; the calendar marks cup weeks and Thursday's tie;
  the match intro names the round and says penalties decide a draw; full time
  shows penalties, whether you are through and the prize; the news app reports
  each round and shocks; the season review gives how far you went.
- **Files:** `logic.js` (cups, clubs, draw, schedule, penalties, rewards,
  cup-tied rule, old saves), `game.js` (match window, cup screen, calendar,
  match screens), `phone.js` (Cup app and news).
- **Later change:** D41: a tie missed while injured or banned costs no
  reputation or form.

## D32 — Football Striker: the Champions League (added 2026-12-16)

**Decision:** At the user's request ("add a Champions League too"), professional
seasons have a continental competition alongside the league and the cup.

- **One per continent.** Clubs in the European leagues play the Champions
  League. Brazil's clubs play the Copa Libertadores, the MLS the CONCACAF
  Champions Cup and the J1 League the AFC Champions League Elite, so every
  professional league has one. Youth players do not play in them.
- **Who qualifies.** The top of last season's table: three clubs from England,
  Spain, Italy and Germany, two from France, Portugal and the Netherlands (18
  in all, from the leagues already in the game). The holders come back if they
  did not qualify. In a first season, or for leagues you are not in, the
  strongest clubs go, with a little chance. The other continents add real
  clubs from outside the leagues here (River Plate, Club América, Al-Hilal and
  others). A club that is not in it sees a message saying where it has to
  finish.
- **Formats, scaled down from the real ones.**
  - Champions League: a league phase like the real one since 2024: three pots
    by rating, each club meets two from every pot, one at home and one away,
    and clubs from the same country are kept apart where the draw allows. The
    top eight go through: 1st v 8th and 4th v 5th on one side, 2nd v 7th and
    3rd v 6th on the other. Quarter-finals and semi-finals over two legs, the
    better seed at home second; a one-match final.
  - AFC Champions League Elite: the same league phase, then one-off
    quarter-finals, semi-finals and final, as in its finals week.
  - Copa Libertadores: four groups of four, home and away; group winners meet
    runners-up over two legs, then two-legged semi-finals and a one-match final.
  - CONCACAF Champions Cup: knockout from the start, eight seeds against eight
    others over two legs, then the same as above.
  - Ties level on aggregate go straight to penalties (no away goals, as now;
    no extra time, as in the cup). Your kicks get the same small edge as in the
    cup.
- **When.** Matches are on Tuesday or Wednesday, as in real life, in weeks free
  of cup ties and internationals, ending with the final in week 17 (in
  England: weeks 3, 4, 6, 7, 9, 10, then 11 and 14, 15 and 16, and 17). In a
  week when your club plays in it, that week's midweek league match moves to
  Thursday or Friday. Letting Wednesday end without playing means the team
  plays without you, with the usual loss of reputation and form. Other clubs'
  matches are played on Wednesday night.
- **Rewards.** Prize money for each win (half a weekly wage) or draw, a weekly
  wage for reaching the knockouts, one and a half for each round won, four for
  winning the final; more reputation and XP than a league match. Winning the
  final gives a trophy, +3 skill points, +40 reputation and +100 XP. No
  cup-tied rule: as UEFA now allows, a player who moves mid-season can play
  for the new club if it is still in.
- **Moving mid-season and older saves.** Moving within a continent keeps the
  same competition. Moving to another continent, or loading a save from before
  this, starts that competition with the matchdays already gone played
  (yours without any penalty), fitted around the cup's weeks; if they do not
  fit, it starts next season. A new club's cup may then share a week with a
  continental match: that week the squad plays the midweek league match and
  you are rested, with no penalty.
- **Screens.** A Champions app on the phone and a button on the league screen
  open the competition: the league phase table (or the groups) with your
  matches, and the knockout bracket with both legs and the aggregate. The
  calendar marks continental matchdays (★) and the moved midweek match; the
  match intro names the stage and the first-leg score; full time gives the
  table position, the aggregate or the next round, and the prize money; the
  news reports each matchday; the season review says how far you went and
  whether you qualified for next season.
- **Saved state.** `career.euro` holds the teams, matchdays (week, fixtures,
  results), the knockout ties with aggregates and penalties, and the winner;
  your club's progress is worked out from the results. `career.qualified`
  carries last season's top clubs and the holders into the next draw.
- **Files:** `logic.js` (competitions, clubs, qualification, draws,
  schedule, results, rewards, old saves, resting in clash weeks), `game.js`
  (match windows, competition screen, calendar, match screens, help),
  `phone.js` (Champions app and news).
- **Later change:** D41: a match missed while injured or banned costs no
  reputation or form.

## D33 — Football Striker: contract talks at any time (added 2026-12-16)

**Decision:** At the user's request ("make it that I can already in any moment
of the season start negotiating contracts with teams"), you can open contract
talks with any club, or your own, on any day of the season. As in real
football, the move itself waits for a transfer window.

- **Contracts.** Every professional has one: a weekly wage and the last season
  it runs to. Wages come from the contract (still raised by agent and skill
  bonuses) instead of from the club alone. In the final year a message says so,
  and other clubs are keener. A contract that runs out is extended for two
  seasons at the start of the next, at no less than the player's market wage.
- **Who will talk.** Interest is worked out from the same scouting as the
  transfer offers (league links, ability against the club's level, reputation,
  an agent's reach, the academy's parent club), with a little chance that
  changes each week, so a club can say "Keen", "Interested", "Might listen" or
  no, with a reason ("Not ready yet", "Too small for you"). Clubs that made an
  offer always talk. Your own club offers a new contract, once a season.
- **The talks.** The club makes an opening offer: a weekly wage, seasons (up to
  five, fewer as you get older) and a signing bonus. You set your demands
  with − and + and make a counter-offer. Inside the club's hidden limits it
  says yes; above them it loses patience (two hearts for a demand far above,
  one otherwise) and moves halfway towards you, never past its limit. With no
  patience left, talks end and that club will not talk for four weeks. Keen
  clubs open higher, go further and have more patience; an agent adds a heart,
  raises the limits by its reach and gives an estimate of the top wage.
- **When you move.** A deal agreed while a window is open moves you at once.
  Agreed before the mid-season window, the move happens as it opens (week 10,
  or week 6 in the academy), at the start of that week, with the usual
  mid-season rules for the new club's league, cup and continental competition.
  Agreed after it, you join in the summer: the season review shows the agreed
  move with a Join button. While a move is agreed, other talks are closed;
  calling it off, or signing for another club, costs 15 reputation. A new
  contract with your own club starts at once.
- **Offers.** Transfer offers in the windows and the summer now show their
  weekly wage, and have Sign (as offered) and Negotiate buttons. The summer
  review shows three offers and a button to see them all and talk to any club.
- **Screens.** "Talk to any club" on the Transfers screen, "Talk to clubs" at
  the sports agency and on the season review open a list: the clubs interested
  in you (yours first, then offers, then by interest and size) and each
  league's ten clubs, with their level, your role, the wage they would pay and
  their interest. The talks screen shows their offer, your demands, the
  club's reply and its patience.
- **Older saves** get a contract at the wage they had, to the end of next
  season.
- **Saved state.** `career.contract` (`club`, `wage`, `until`),
  `career.talks` (the talks in progress, with the club's limits),
  `career.deal` (an agreed move: terms and `mid` or `summer`),
  `career.talkOff` (clubs not talking, until which week) and
  `career.renewed` (the season of the last new contract).
- **Files:** `logic.js` (contracts, wages, interest, talks, deals, moves at
  the window, contract ends, older saves), `game.js` (Transfers screen, offer
  cards, clubs list, talks, season review, the move at the window, help),
  `stores.js` (the agency's button).
- **Later change:** D46: the manager's office can also open talks with your
  own club, with one more round of patience when the manager trusts you; a
  transfer request there makes offers at the next window certain.

## D34 — Football Striker: skill moves as jointed clips with real ball physics (added 2026-12-17)

> **Withdrawn 2026-12-18 (see D35).** The clips were removed and skill moves
> work as they did before this decision. The entry is kept for the record.

**Decision:** At the user's request ("make the skill moves animations and
physics more realistic"), every skill move (all 37 in the skill trees) is now a
short clip of a jointed player and a real ball, made in a new file,
`football-striker/skills.js`. The match and two drills play the clips instead
of the old wiggle and nudge.

- **How a clip is made.** Each move is written as a few keys: where the hips
  are (mostly relative to the ball), where each foot is planted, and touches.
  A touch names the foot, the part of the foot (inside, outside, laces, toe,
  heel, sole, the top of the foot, the calf) and the ball's new velocity. The
  file then:
  - simulates the ball at 240 steps a second, with the match's gravity and
    bounce, rolling friction and spin;
  - places the foot against the ball at each touch, moving along the change in
    the ball's velocity, with a wind-up before and a follow-through after;
  - adds running steps into and out of the move;
  - solves both legs with two-bone IK (hips drop when a planted foot needs it);
  - keeps feet out of the ball between touches;
  - adds the torso lean, shoulder twist, balancing arms and head.

  Clips are built once, when first used, at 30 frames a second, so nothing
  changes from one play to the next.
- **Drawing.** `StrikerArt.athlete` paints the joints as shaded limbs, kit,
  boots, head and hair, with the ball drawn in depth order (a leg in front of
  the ball hides it). Each frame is painted once and cached. The shadow is the
  limbs cast along the sun, or straight down under floodlights.
- **In a match.** A skill button checks the chance as before, then:
  - The clip plays at your position, facing one of 16 directions, mirrored to
    go the way the stick points (or away from the nearest defender).
  - You cannot be tackled during a move that lands. Defenders in front bite at
    the fake (stunned, stepping the wrong way). A defender who closes in is
    held off at arm's length.
  - A failed move loses the ball with a heavy touch at its key moment.
  - Flicks release the ball to the match physics. The Flick Up Volley shoots
    if the goal is in range.
  - At the end of the move you run on with a burst.
- **In the drills.** The take-on drill plays the clip and the defender bites
  on the sell; a failed move loses the ball at the key touch. A flicked ball
  is free until it comes down. Joga Bonito plays your best move of the answer's
  family (or a basic one: Sombrero, Feint and Exit, Nutmeg, Roulette), then
  you run on.
- **Files:** `skills.js` (new), `art.js` (`athlete`), `matchplay.js` (skill,
  trick step, hold-off, drawing), `drills.js` (take-on and Joga Bonito),
  `index.html` (the new script).
- **Not changed:** chances, cooldowns, the skill trees and saves.

## D35 — Football Striker: skill move clips withdrawn (added 2026-12-18)

**Decision:** At the user's request ("ditch the skill move animations, make
thing back to normal"), D34 is undone. Skill moves are back to the version
before it:
- a successful move gives a short shimmy, a sidestep and a burst, and stuns
  defenders within reach;
- a failed move loses the ball at once;
- the take-on and Joga Bonito drills use their earlier animations.

- **Files:** `football-striker/skills.js` is deleted. `art.js`, `matchplay.js`,
  `drills.js`, `index.html` and `tests/logic.test.cjs` are back to the
  contract talks release (commit 18ffa8d).
- **Not changed:** chances, cooldowns, the skill trees and saves. D34 saved
  nothing, so saves need no migration.
- **Later change:** D40 adds full-screen cinematics for the four special shots
  only. It is a short cut-away over a frozen match, not a skill-move clip, and
  this decision still stands for skill moves.

## D36 — Football Striker: personality traits and playstyles (added 2026-12-19)

> **Partly superseded by D37 (2026-12-20):** the 24 playstyles below were
> replaced by 36 football-ability playstyles, including four special shots. The
> traits, PP, Core and Side ranks, signatures, clashes, instinct and urges stand
> as written. The rationale is kept for the record.

**Decision:** At the user's request ("invest points into personality traits like
rebel, team player… depending on which personality trait I have most invested I
can unlock playstyles up to level 3… the trait I have the 2nd most points
invested … only … up to level 1… make it a very dynamic and unique system"), the
career gains a persona. The rules live in a new pure module,
`football-striker/persona.js` (`StrikerPersona`, also `StrikerLogic.PE`).
- **Traits:** six: Rebel, Team Player, Leader, Showman, Workhorse and Ice Cold.
  Persona points (PP) go into them, up to 15 points each.
- **PP:** a new career starts with 2. Each level-up gives 1 PP (2 on every fifth
  level), alongside the skill points it already gave.
- **Ranks:**
  - The trait with the most points is the **Core**: its playstyles go up to level 3.
  - The second is the **Side**: its playstyles go up to level 1.
  - The rest are locked.
  - A tie goes to the trait that reached that total first (each point stamps a
    sequence number).
- **Playstyles:** four per trait, 24 in all, each with three levels.
  - Level n costs n PP. Levels 2 and 3 also need 4 and 7 points in the trait.
  - Some are always on (existing effect keys, plus three new rating keys:
    `goalRating`, `assistRating` and `skillRating`).
  - Others are **live**: in a match they switch on and off with the score, the
    clock, home or away, a stronger opponent, a big game, completed passes or
    the half-time talk. Big games are a 78+ side, a final, a cup tie from round
    3, or a two-legged continental tie.
  - When a trait drops in rank, levels above its new cap stay owned but rest
    **dormant**, and come back when it climbs again.
- **Persona:** your Core and Side make a title, "The <Side adjective> <Core
  noun>", e.g. "The Flashy Renegade". Each of the 15 pairs has a **signature**
  effect, switched on at Core 5 and Side 3.
- **Clashes:** three pairs clash (Rebel–Leader, Team Player–Ice Cold,
  Showman–Workhorse). A clash makes ratings swing 25% harder around 6.5 and
  gives +15% XP.
- **Instinct:** how you play fills a 0–100 meter for each trait:
  - match stats, at about a dozen urges per 60 matches in a simulated season;
  - mentor lessons (mostly when a medal improves) feed Workhorse;
  - the first side game of the day feeds the trait it matches;
  - tagged phone replies, including new persona reactions from the manager,
    captain, fan, physio or agent.
- **Urges:** a full meter becomes an urge (at most 3 wait at once). You can:
  - **embrace** it: +1 point in that trait, free, or 1 PP if it is maxed;
  - **let it go**: +40 XP.

  So your play can reshape your Core and Side, but only with your say-so.
- **Fresh start:** a sports psychologist (£1,500 + £250 per level) refunds every
  PP spent. Points from embraced urges are lost.
- **Screens:**
  - a Persona app on the phone, with a badge counting PP plus waiting urges;
  - the Persona screen: trait list with +1 buttons, the selected trait's
    playstyle cards, the persona and signature panel, and urge prompts;
  - live playstyle chips and kick-in popups in matches;
  - a fourth half-time talk, "Lift them", with Half-Time Speech;
  - urges on the full-time card, the lesson result and side-game dialogs;
  - one line on the Help screen.
- **Why:**
  - Ranking by points with hard caps does exactly what was asked.
  - Live conditions, signatures, clashes and instinct urges make it dynamic, and
    each Core and Side pair different.
  - Urges ask rather than apply on their own, so the points you choose stay in
    charge.
- **Saves:** still version 3. `validate` fills in `career.persona` for older
  saves with 1 PP per level already reached plus the starting 2. It repairs odd
  values (caps points at 15 and levels at 3, drops unknown playstyles and
  traits, keeps at most 3 urges).
- **Phone roll:** the phone's day roll changes very little between matches
  (it is the first output of a seeded generator). Persona reactions therefore
  use their own hashed roll, about 35% of matches.
- **Files:**
  - new: `persona.js`;
  - changed: `logic.js`, `matchplay.js`, `game.js`, `phone.js`, `index.html`
    (script order: `persona.js` before `logic.js`), `source.html` and
    `tests/logic.test.cjs` (two new tests).
- **Later change:** D42 adds Specialties, a persona-like system of five
  legends with their own live effects, shown as badges beside the instincts.

## D37 — Football Striker: playstyles as football abilities, with special shots (added 2026-12-20)

**Decision:** The user clarified what playstyles should be: "playstyles like,
trickster (better dribbling), incisive pass (pinpoint passing and higher chance
to assist), bruiser (more physical, can get the ball back more, harder to get
tackled), curve/power shot (special power shot or curve skill move), speedster
(becomes way faster) and much much more". The 24 personality-flavoured
playstyles of D36 are replaced by 36 football abilities, six per trait, each
with a real match mechanic.
- **What stays from D36:** the six traits, PP, the Core (Lv3) and Side (Lv1)
  rule, level costs and point needs, dormant levels, signatures, clashes,
  instinct and urges.
- **The list** (special shots marked; bracketed ones are live, switching on in
  a match when their condition holds):
  - Rebel: Speedster, Quick Step, Knuckleball (special), Against the World
    [losing], Giant Killer [stronger opponent], Snapback.
  - Team Player: Incisive Pass, Laser Pass, Long Ball, Give and Go, Link-Up Play
    [after 4 good passes], Tempo Setter.
  - Leader: Armband, Rallying Cry [60' and not winning], Half-Time Speech
    [after "Lift them"], Organiser, Composure, Talisman [10 minutes after you
    score or assist].
  - Showman: Trickster, Curve Shot (special), Chip Shot (special), Wrong-Foot,
    Showboat, Showtime [at home].
  - Workhorse: Bruiser, Engine, Ball Hawk, Long Legs, Never Say Die [75'], Shot
    Blocker.
  - Ice Cold: Power Shot (special), Clinical, Poacher, Long Ranger, Big Game
    Player [big games], Late Show [80'].
- **Names:** the user's own (Trickster, Incisive Pass, Bruiser, Power and Curve
  Shot, Speedster), plus generic football terms and original names. No other
  game's list is copied.
- **Mechanics** (all in `matchplay.js`, as new effect keys read live from
  `m.fx`):
  - Pace: Speedster (sprint speed), Quick Step (longer, faster bursts after skill
    moves and wrong-foots), Give and Go (a burst after each pass, longer
    one-two window). Live pace boosts now scale your speed mid-match, not just
    at kick-off.
  - Dribbling: Trickster (surer skill moves, quicker recharge, ball kept closer
    at a sprint), Wrong-Foot (sharp turns beat defenders more often and for
    longer), Showboat (beaten defenders stay down longer, wider stun, rating per
    skill move).
  - Passing: Incisive Pass (truer passes; team-mates finish your passes better
    and shoot more often; a longer assist window; rating per assist), Laser Pass
    (firmer passes that are harder to cut out), Long Ball (long passes far more
    accurate), Tempo Setter and Armband (team-mates pass better, play to a
    higher rating).
  - Defending: Bruiser (stronger on the ball, surer tackles, tackled players down
    longer), Snapback (quicker, surer tackles for 4 s after losing the ball),
    Long Legs (tackle reach), Ball Hawk (interception reach), Shot Blocker (a
    chance to charge down a shot from close by), Organiser (team-mates tackle
    better), Engine (less tiring, faster recovery).
  - Finishing: Clinical (steadier shots), Poacher (steadier in the box, rating
    per goal), Long Ranger (distance costs less accuracy), Composure (steadier
    with a defender close).
- **Special shots:** Power Shot, Curve Shot, Chip Shot and Knuckleball each add
  a button at the top of the match skill-move column (keys 1–9 as before), with
  its own recharge: 10 s at Lv1, down to 5–6 s at Lv3. A button works only with
  the ball at your feet.
  - **Power Shot:** up to 50% faster than your hardest normal shot, lifted to
    cross the line under the bar.
  - **Curve Shot:** struck outside the post and bent back in. The bend is solved
    by simulating the same flight the ball will take, so it lands where you
    aim. Keepers read the straight line, so they are late.
  - **Chip Shot:** a flight solved to clear the keeper where he stands and drop
    under the bar on the line. It beats keepers off their line, not one on it.
  - **Knuckleball:** a wobbling flight the keeper cannot read.
  - **Keepers:** every special shot carries a "late" value. The keeper reacts
    0.05–0.25 s later and moves a little slower, and he cannot simply gather a
    fast special shot: he must hold it like any save, so many are parried.
- **Balance:** checked with a headless shot simulator (no defenders, 60–120
  shots per spot) at a 65-rated Lv1 player and a 75-rated Lv3 player:
  - normal shots score 0% from the edge of the box and beyond;
  - Lv1 specials score about 10–50% in their best spot;
  - Lv3 Power Shot scores about 50% from the edge and from long range;
  - Chip Shot scores 50–70% against a keeper rushing out, and almost never
    against one on his line.

  Full bot matches with each trait's six playstyles at Lv3 stay within a few
  goals of no playstyles. Bruiser was trimmed (strength +6/10/15%) because it
  stacked most.
- **Screens:** the Persona screen's 2×2 cards become a six-row list (name,
  kind, level pips) and a detail panel for the chosen playstyle. The panel shows
  all three levels (owned, dormant, still to come, locked) and the learn or
  upgrade button. Learning a special shot says its button appears in matches.
- **Saves:** still version 3. A save holding a retired playstyle id has it
  removed and its PP (1 + 2 + 3 per level owned) refunded, so nothing spent is
  lost.
- **Why:** this is what the user described: playstyles as on-pitch abilities,
  with the shots they named as special skill-style moves. The trait ranks still
  decide what you can have, so investing in a personality now shapes how you
  play.
- **Files:** changed `persona.js`, `matchplay.js`, `game.js` and
  `tests/logic.test.cjs` (updated persona tests and one new match test).
- **Later change:** D39 adds two skill-move specials to every trait, so each
  trait now has eight playstyles and the Persona list has eight compact rows.
- **Later change:** D40 gives each special shot a full-screen cinematic in
  place of its name popup; the shots themselves play exactly as described here.
- **Later change:** D42 adds one signature move per legend specialty (Elastico,
  In Behind, Rocket, Crunch, Roulette) to the specials column.

## D38 — Football Striker: an icon for every playstyle (added 2026-12-20)

**Decision:** At the user's request ("Make a special little icon for each
playstyles"), each of the 36 playstyles gets its own original 16×16 pixel icon.
The icons are in a new data module, `football-striker/psicons.js`
(`StrikerPsIcons`).
- **Format:** one string per row, one palette letter per pixel. `c`, `d` and
  `l` are the playstyle's trait colour, a darker and a lighter shade of it, so
  each trait's six icons share a colour. Outlines use the game's ink, as the
  shop icons in `art.js` do.
- **Drawing:** `draw(ctx, id, x, y, scale, color, { dim })` paints each icon
  once per colour, size and state into a small canvas and copies it. Greyed
  icons (`dim`) are for playstyles you have not learned or that are asleep.
- **The pictures:** each shows what the playstyle does:
  - Rebel: a lightning bolt (Speedster), a boot with a spark (Quick Step), a
    wobbling ball (Knuckleball), a raised fist (Against the World), a slingshot
    (Giant Killer), a ball inside a turning arrow (Snapback).
  - Team Player: an arrow in a target (Incisive Pass), a ball on a beam (Laser
    Pass), a high dotted arc (Long Ball), two arrows passing each other (Give
    and Go), chain links (Link-Up Play), a metronome (Tempo Setter).
  - Leader: a captain's armband (Armband), a megaphone (Rallying Cry), a speech
    bubble (Half-Time Speech), a tactics clipboard (Organiser), balanced stones
    (Composure), a star medallion (Talisman).
  - Showman: a top hat with sparkles (Trickster), a curling dotted path
    (Curve Shot), a ball lifted over a keeper (Chip Shot), a zigzag arrow
    (Wrong-Foot), sunglasses (Showboat), a spotlight (Showtime).
  - Workhorse: a flexed arm (Bruiser), a gear (Engine), a hawk's head (Ball
    Hawk), a sliding leg with a reach arrow (Long Legs), an hourglass (Never Say
    Die), a shield and a ball bouncing off it (Shot Blocker).
  - Ice Cold: a flaming ball (Power Shot), crosshairs (Clinical), a fox, for
    the fox in the box (Poacher), a far goal and a long dotted shot (Long
    Ranger), a trophy (Big Game Player), a clock with its last stretch
    coloured in (Late Show).
- **Where they show:**
  - Persona screen: beside each name in the playstyle list, and at twice size
    on a trait-tinted tile in the detail panel;
  - matches: on the special-shot buttons (greyed, with the seconds left, while
    recharging) and on the live playstyle chips, which grew from 13 to 17 px to
    fit them.
- **Making them:** the pictures were drawn with a small authoring script
  (shapes, an automatic ink outline, then hand touches) and checked on an
  enlarged sheet at 1× and 2×, on light and dark backgrounds. Several were
  redrawn after review: the boot, the sliding leg, the chip and the curve and
  long-ball trails. Only the finished row strings are committed. They are
  generic football and sporting symbols, not copied from any other game.
- **Why:** an icon makes each playstyle easy to tell apart at a glance in the
  list and mid-match, and the trait colour ties each one to its trait.
- **Files:**
  - new: `psicons.js`, loaded after `art.js` in `index.html`;
  - changed: `game.js`, `matchplay.js`, `source.html` and
    `tests/logic.test.cjs` (one new test).
- **Later change:** D39 adds 12 icons for the new skill-move specials (48 in
  all).

## D39 — Football Striker: skill-move specials for every trait (added 2026-12-20)

**Decision:** At the user's request ("Add more skill move playstyles for each
trait"), every trait gains two skill-move specials: playstyles that, like the
special shots of D37, add their own button to the match skill-move column with
a recharge. Each trait now has eight playstyles (48 in all), and every trait
has at least two match buttons.
- **The twelve** (names are generic football terms or original; the tree skill
  moves' names, such as Nutmeg or Rainbow Flick, are not reused):
  - Rebel: **Panna** (through the legs of the defender in front; he is beaten
    for 1–1.6 s and the ball rolls on behind him for you) and **Knock and Run**
    (knock it 10–13 m ahead and sprint 25–45% faster after it).
  - Team Player: **Wall Pass** (to the nearest team-mate who is not behind you;
    he plays it straight back into space ahead of you) and **No-Look Pass**
    (your normal pass target; defenders near you are fooled for 0.5–0.9 s).
  - Leader: **Hold-Up Play** (untackleable for 1.5–2.5 s while team-mates push
    up; your next pass is 10–20% truer) and **Draw the Foul** (for 2–3 s a
    tackle on you is a foul 70–100% of the time: a free kick where you went
    down, with their players pushed 70 px back).
  - Showman: **Up and Over** (flick it over every defender close in front, who
    are beaten for 0.7–1.1 s) and **Samba Feet** (for 3–4 s every sharp turn
    wrong-foots the man near you, and tackles on you are harder).
  - Workhorse: **Shoulder Barge** (played without the ball: knock the man on it
    off it from 3–4 m, 75–95% of the time) and **Bulldozer** (for 1–1.4 s no
    outfield player can tackle you, and anyone you run into goes down).
  - Ice Cold: **Round the Keeper** (with the keeper within 10–13 m, he goes down
    the wrong way for 0.9–1.3 s while you go round him) and **In the Zone**
    (everyone else, and the loose ball, runs at 50–60% speed for 2–3 s, until
    the ball leaves your feet).
- **How they work** (all in `matchplay.js`):
  - `special(m, key)` sends the shot kinds down the D37 path and the rest to a
    new `trick()`. A trick that cannot be played now (no defender in front, no
    team-mate near, the keeper too far, too far from the man on the ball) says
    why in a small popup and costs no recharge.
  - A ball a trick knocks on for you (Panna, Knock and Run, Up and Over), and
    both passes of the Wall Pass and the No-Look Pass, carry a short "only for"
    window (`ball.safeT`, `ball.safeFor`): no other outfield player can take
    it, though keepers still can. Collecting your own knock-on gives half a
    second clear of tackles.
  - Timed specials (Hold-Up Play, Draw the Foul, Samba Feet, Bulldozer, Knock
    and Run, In the Zone) draw a pulsing ring in the trait colour round your
    player; In the Zone also washes the pitch blue.
  - Shoulder Barge is the one special played without the ball: its button
    lights up when an opponent outfield player has it.
  - Only existing feedback is used: popups, stuns, bursts, the ring and the
    keeper's own falling pose. No new animation clips (D35 stands).
- **Descriptions:** each kind has its own wording in `persona.js`, with match
  distances in metres (12.6 px each), for example "Through the legs of a
  defender within 4m, who is beaten for 1.3s, every 7s".
- **Balance:** headless trials (40 each) confirm every trick does its job:
  Panna, Knock and Run, Up and Over and the passes keep the ball; Draw the Foul
  wins a free kick; Round the Keeper scores 40 of 40 against 21 of 40 for the
  same run without it. In full bot matches the first Bulldozer (2 s
  untackleable, and keepers unable to smother) took Workhorse to 24 goals a
  match, so it was cut to 1–1.4 s, a 10–12 s recharge, a 0.7 s knock-down, and
  keepers can still smother it. Workhorse alone with its specials is now about
  11 goals against 10.75 without them. The bot's Workhorse + Rebel stack
  still runs high (about 21 goals) but does the same with the plain Fake
  Shot tree move and no specials, so Panna adds nothing beyond what skill
  moves already give.
- **Screens:** the Persona list rows shrink from 28 to 21 px to fit eight; each
  still shows the icon, name, kind and level pips. The help text says special
  playstyles add buttons for shots and skill moves.
- **Saves:** no change; the new ids are simply not owned yet.
- **Why:** the user wanted more skill-move playstyles for each trait. Two per
  trait gives every personality its own match buttons, each with one clear
  football idea that plays differently from the tree's skill moves.
- **Files:**
  - changed: `persona.js`, `matchplay.js`, `game.js`, `psicons.js` (12 new
    icons);
  - `tests/logic.test.cjs`: updated persona counts and one new match test.
- **Later change:** D41 brings in a referee. A Draw the Foul tackle is a
  free kick with the other side 100 px back (was 70 px), and the fouler is
  booked more often than for an ordinary foul.
- **Later change:** D42 puts the active specialty's signature move first in the
  specials column, with its emblem.

## D40 — Football Striker: full-screen cinematics for the special shots (added 2026-12-20)

**Decision:** At the user's request ("Make it for that some shooting playstyle
skill moves there is a very special full screen animation"), each of the four
special shots of D37 (Power Shot, Curve Shot, Chip Shot and Knuckleball) now
plays its own full-screen cinematic when fired in a match.
- **Not D34 again:** D35 withdrew the jointed skill-move clips, and it still
  stands. Dribbling skill moves and the D39 skill-move specials play exactly as
  before, with their popups. This is a separate, short cut-away drawn over a
  frozen match, only for the four special shots.
- **The sequence** (2.3 s in all):
  - a white flash and letterbox bars;
  - a cut-in: a slanted band in the playstyle's trait colour with rushing
    lines, your portrait sliding in, then the playstyle's icon, "SPECIAL SHOT",
    your surname and the shot's name slamming in;
  - a scene of its own for each shot (below);
  - a white flash back to the pitch, where play goes on.
- **The scenes** (all original canvas drawing in the game's palette, using the
  existing portrait, runner and keeper painters):
  - **Power Shot:** side on, against focus lines: the run-up, the leg drawn
    back, then a strike with a punch-in, a shake, an impact star and shock
    rings. The ball leaves in slow motion and then streaks away on a fire
    trail with embers.
  - **Curve Shot:** from behind the shooter at a floodlit night game with a
    crowd and camera flashes. A faint straight line shows where it seems to be
    going; the ball swings out wide of the post on a glowing trail and bends
    back into the top corner as the keeper dives too late.
  - **Chip Shot:** low down in slow motion against a sunset. The keeper, a
    silhouette, charges out and leaps; the ball floats over his hands, with
    rings and sparkles at the top of its arc.
  - **Knuckleball:** from the keeper's eyes. The taker, far out, has just
    struck it. The ball comes straight at you with no spin, swerving all the
    way in, with colour-split ghosts and heat haze. Your gloves rise a beat
    behind and go the wrong way; it ends filling the screen.
  - Each scene stops before the ball arrives. The real result (goal, save or
    miss) is still decided by match play, so a scene never shows a goal that
    did not happen.
- **How it works:**
  - The shot is struck as before, then `m.cine` is set. `update()` returns
    straight away while it runs: the clock, players, ball and popups all hold
    still. When it ends, the ball carries on from the same place at the same
    speed, so the shot plays exactly as it would have without the scene.
  - `cinematics.js` draws every frame from the elapsed time alone; there is no
    stored animation state.
  - Sounds come from the existing set: a whoosh at the cut-in, the fanfare as
    the name lands, and the strike when the scene's ball is hit.
  - No other special or skill move can be played while it runs.
- **Skipping:** a tap anywhere, Space, Enter, J or the gamepad action skips to
  the closing flash. A press in the first quarter second does not count, so the
  press that fired the shot cannot skip it straight away. A hint in the bottom
  bar says "Tap or press Space to skip".
- **Reduced motion:** a still cut-in card (portrait, icon and name) for 1.1 s,
  with no flashes, shaking, sliding or moving lines, and the fanfare only.
- **No setting:** every special shot plays it. It lasts 2.3 s, can be skipped,
  and the match clock is stopped, so it never costs match time.
- **Why:** the user asked for a very special full-screen animation for the
  shooting playstyles. A freeze-frame cut-in followed by a scene of its own
  makes each shot feel special, and it changes nothing about how the shots
  play.
- **Files:** new `football-striker/cinematics.js` (`StrikerCine`); changed
  `matchplay.js` (`m.cine`, the freeze, `skipCine`), `game.js` (tap to skip),
  `index.html`, `source.html` and `tests/logic.test.cjs` (one new test).
- **Later change:** D42's Rocket (CR7's specialty) uses the cinematic with the
  legend's colour and emblem.
- **Later change:** D45 plays your goal celebration the same way: the match
  waits, a tap skips, and reduced motion shows a still card.

## D41 — Football Striker: a more realistic game (added 2026-12-27)

**Decision:** At the user's request ("Add more features to make the game more
realistic"), matches now have a referee, fouls, cards, penalties, offside,
injuries and weather. The career now has injuries with time out, bans, ageing,
a top-scorer race and individual awards.
- **The referee:**
  - One of 12 invented names is drawn for each match, with a strictness from
    0.75 to 1.3, shown before kick-off as strict, fair or lenient.
  - He is drawn on the pitch, following play on a diagonal. He wears black, or
    yellow when either team wears a dark kit, and holds up each card he shows.
- **Fouls on you:**
  - A tackle on you is a foul 34% of the time from behind and 9% from the
    front. Those chances are ×1.4 when you are at speed, ×1.15 on a wet pitch
    and ×0.45 in their box.
  - The result is a free kick where you went down, or a penalty in their box.
  - The fouler is booked 32% of the time from behind and 10% from the front
    (+12% for a Draw the Foul tackle, see D39), times the referee's strictness.
  - Denying an obvious chance (the last defender, central, in their third) is a
    red card 35% of the time, times strictness.
  - A foul can hurt you: 5% of fouls (×1.6 from behind, and more on tired legs).
    Of those, 62% are a knock you play on with, 30% an injury that ends your
    match and 8% a serious one.
- **Your fouls:** a tackle you make can be a foul:
  - a missed tackle: 25% from behind, 8% from the front;
  - a won tackle: 10% from behind, 1.5% from the front.
  These are scaled by (1.3 − 0.6 × tackling), +3% when wet, ×0.45 in your own
  box and ×0.6 once you are booked. You are booked 16% of the time from behind
  and 5% from the front (+10% in the box), times strictness, with the same red
  card for denying an obvious chance. A missed tackle on a wet pitch slides you
  past him.
- **Between other players:** 20% of AI tackles are fouls (×1.15 wet, ×0.25 in
  the box): a free kick or a penalty. The fouler is booked 25% of the time from
  behind and 8% from the front, times strictness.
- **Free kicks and cards:**
  - At a free kick the other side stands at least 100 px from the ball.
  - Two yellows make a red. A sent-off player leaves the pitch and his team
    plays on 4 rating points weaker.
  - The cards each team has had show under its name on the scoreboard, and your
    own booking shows by your name.
- **Penalties:**
  - The ball goes on the spot, everyone else stands outside the box and the
    keepers stay on their lines.
  - You take your team's: hold SHOOT and aim up or down. A penalty rises less
    and strays less than an open-play shot.
  - Their best player takes theirs.
  - As the kick is struck the keeper guesses: left 43%, right 43%, staying put
    14%.
  - Measured: a firm placed penalty scores about 74% of the time, a full-power
    one about 48%, and theirs about 71%.
- **Offside:**
  - When a team-mate passes to you while you are in their half, ahead of the
    ball and beyond the second-last defender (the keeper counts), the flag goes
    up as you collect it: a free kick to them.
  - There is no offside from a throw-in, corner or goal kick.
  - Team-mates mostly hold the pass while you are offside.
  - A dashed red line with an OFFSIDE tag shows when a team-mate has the ball
    and you are offside.
- **Leaving the pitch:**
  - A second yellow or a straight red sends you off.
  - An injury that ends your match has you helped off.
  - Either way a panel says why, and "Simulate the rest" plays out the match
    (with ten men after a red).
  - Ratings lose 0.4 for a yellow and 1.5 for a red.
- **Weather and fitness:**
  - The day's weather in the city reaches the match.
  - **Rain:** the ball skids on after bouncing, keepers spill more (their sure
    hands −0.1), sharp turns at a sprint can slip (7% × (1.4 − agility)), and
    defenders are wrong-footed a little more. Streaks and splashes are drawn,
    also with reduced motion.
  - **Heat:** a sunny day in a warm city between 11:00 and 17:30. Sprinting
    tires you 20% faster and you recover 15% slower.
  - **Match fitness:** energy at kick-off sets your match fitness (full at 80%
    of your maximum energy). Low fitness lowers your stamina ceiling (to 70% at
    worst) and raises your injury risk (up to ×1.9).
  - Sprinting flat out on empty legs for more than 4 s can pull a hamstring.
- **Injuries in the career:**
  - Six kinds: dead leg (1–2 days), twisted ankle (3–6), groin strain (5–9),
    hamstring strain (6–12), calf tear (9–15) and knee ligament sprain (14–24).
    The kind is picked by how bad the knock was.
  - While injured you cannot play, take lessons, train with the squad, play
    street football or play side games (the quiz is allowed). The gym stays
    open.
  - Each day heals a day. A physio session (Fitness app, 1 h, €40 in the youth
    game and €160 as a pro, once a day) takes off another day. The summer break
    takes off 21 days.
  - A lesser knock on top of an injury adds a day.
- **Bans:**
  - A second yellow bans you from 1 club match, a straight red from 2.
  - Every fifth yellow card in a season (club matches) means a one-match ban.
  - Cards for your country stay there, and a club ban does not stop you
    playing for your country.
- **Missing matches when you cannot play:**
  - A league, cup or Champions League match missed while injured or banned
    carries no loss of reputation or form. You watch from the stands, and that
    serves a match of a ban.
  - An international while injured: you are withdrawn from the squad, with no
    penalty.
  - The Match button and the stadium offer "Watch from the stands", and the HUD
    shows a red cross (injured) or a red card (banned).
- **Ageing**, at the start of each season:
  - up to 21: +2 strength and +1 stamina;
  - from 28: +1 football IQ;
  - from 30: sprint speed and acceleration fall by 1 to 4 a year;
  - from 31: agility −1;
  - from 32: stamina −1 to −3;
  - from 34: strength −1.
  An inbox message lists the changes.
- **The Golden Boot race:**
  - Every club has two invented forwards (48 invented surnames, each used once
    per league). They score 38% and 20% of their club's goals in the simulated
    results; for your club, of the goals you did not score.
  - The league screen has a "Top scorers" view with you in it, even outside the
    top 12.
- **Awards:**
  - **Player of the Month:** when the calendar month turns, if you played at
    least three club matches in it and averaged better than that month's best
    rival (a bar between 7.3 and 8.0). It gives +10 reputation and +400
    followers, with a message from your agent.
  - **At the end of the season:**
    - Golden Boot for the league's top scorer: +20 reputation;
    - Player of the Season (average ≥ 7.5 over at least half the league
      matches): +25;
    - Young Player of the Season (aged 21 or under, average ≥ 7, at least 40%
      of the matches): +12;
    - in the pro game, your place in the World Player of the Year vote (the
      top 30 are shown). Winning it gives +60, 2nd or 3rd +20.
  - Awards show on the season review and in the museum's trophy cabinet, and
    count on the career line.
- **Balance** (headless bot matches, see TESTING.md), per match:
  - about 12 fouls in all (14 in rain), 1.6 yellow cards and 0.07 red cards;
  - you are fouled about twice and give away about two fouls;
  - you are booked about once in three matches;
  - about one penalty in two matches;
  - an injury that ends your match about once in 14 matches.
- **Why:** the user asked for more realism. Referees, cards, injuries, weather
  and awards are what make a season of real football feel real, and each one
  changes how you play or plan your week, not only how it looks.
- **Files:**
  - changed: `logic.js` (injuries, bans, ageing, scorers, awards, save
    upgrade), `matchplay.js` (referee, fouls, cards, penalties, offside,
    weather, fitness, injuries, the off-pitch phase), `game.js` (match panels,
    sitting out, locks, HUD, league scorers, season awards, trophy cabinet) and
    `phone.js` (Fitness app medical section and cards);
  - `tests/logic.test.cjs`: three new tests.
- **Later change:** D42 moves the wall to 9.15 m (115 px) and makes a free kick
  within about 33 m of goal a direct free kick with its own aim view.
- **Later change:** D48 replaces the invented forwards in the Golden Boot race
  with real players from each club; your own club's two stay made-up
  team-mates, and the academies' U18 leagues keep invented names.
- **Later change:** D49 replaces the World Player of the Year vote with the
  Ballon d'Or night after the season (same place formula, plus the World
  Cup); old awards are renamed when a save loads.

## D42 — Football Striker: direct free kicks and five legends' specialties (added 2026-12-28)

**Decision:** At the user's request ("Add a free kick system / And also add
another branch called speciality's … 5 footballers: ronaldinho, Henry, cr7,
Ramos, and zidane … initially blocked … When a speciality is unlocked they
will unlock another skill branch and another system kind of like the persona
system"), matches have a direct free-kick mode, and the career has a
Specialty system: five legends, each locked behind three career challenges,
each with a row in a new ninth skill tree and five mastery levels.
- **When a free kick is direct:** a foul within 420 px (about 33 m) of goal,
  not too wide and outside the box. Anything else is the D41 free kick (a
  short restart). The wall now stands 9.15 m back (`WALL` 115 px, was 100).
- **The set-up:**
  - The wall has 5 players under 230 px, 4 under 300, 3 under 360, else 2. It
    lines up on a point near the near post.
  - Four attackers go to the box with markers.
  - The keeper stands on his line, shaded 14% of the goal's half-width to the
    side the wall leaves open.
  - The clock stops while you line it up, and the camera cuts to the ball.
- **Your free kick** opens a behind-the-ball view: a perspective goal with
  net, crowd and boards, the keeper and the wall as kit-coloured figures, and
  an aim marker in the goal.
  - The stick moves the marker.
  - Pick a style: 1 Curl (bends round or over the wall) or 2 Driven (fast and
    straight). With specialties, 3 Knuckle (dips and wobbles; CR7 level 4)
    and 4 Under (low, under the jumping wall; Ronaldinho level 4).
  - Hold SHOOT to charge (1.1 s) and let go. The meter shows a green band:
    the powers that clear the wall (if everyone jumps) and stay under the
    bar. The line is solved so mid power hits the marker; harder rises,
    softer drops.
  - PASS takes it short instead.
- **Accuracy:**
  - Aim error grows with distance, power and style, and shrinks with your
    long shots, shooting, flair and power, plus `fkSkill` from perks and
    specialties. There is a small power wobble.
  - The wall jumps as you strike. A ball that crosses the wall below its top
    (17 px, +5 px when jumping) is deflected: "Into the wall!".
  - The keeper reads it late: his reaction +0.1 s, +0.16 s for a low ball,
    +0.03 s when it is struck wide of the wall. He predicts the real flight
    and stands, jumps or dives.
- **Their free kicks:** the other team lines up for 1.6 s, then picks a power
  in the green band two times in three. Their aim error is ×1.25 of yours.
  You see a small "X free kick" panel.
- **Balance** (headless simulation): good choices score about 20–40% (curl
  over the wall at the near post, knuckle, under); poor ones 0–15%. Theirs
  score about 17%. Free-kick goals and shots are counted (`fkGoals`,
  `fkShots`), and the full-time screen notes a free-kick goal.
- **Specialties (`legends.js`):**
  - **Ronaldinho, The Magician:** 30 skill moves, 15 assists and a direct
    free-kick goal. Moves: Elastico (beats the defender in front within 4 m,
    and the ball stays with you). Levels: Joga Bonito, Elastico, Samba Smile
    (when winning), Under the Wall, The Magician.
  - **Thierry Henry, The King:** 50 goals, 20 assists and a league title.
    Moves: In Behind (22% faster for 2 s, with or without the ball, and never
    offside while it lasts). Levels: Finesse, In Behind, Big Night (big
    games), Far Corner, The King.
  - **Cristiano Ronaldo, The Machine:** 100 goals, a Golden Boot and three
    direct free-kick goals. Moves: Rocket (a special shot with the D40
    cinematic in green). Levels: Power Training, Rocket, Clutch (from 75'
    if not winning), Knuckleball, The Machine.
  - **Sergio Ramos, The Warrior:** win the ball 80 times, three penalties and
    a cup or continental final. Moves: Crunch (off the ball, every tackle
    wins it for 2.5 s, with no foul). Levels: Iron, Crunch, Stoppage Time
    (from 80'), Organise, The Warrior.
  - **Zinedine Zidane, The Maestro:** 30 assists, a season averaging 7.5 (10
    or more matches) and a continental final. Moves: Roulette (beats
    everyone within 3 m). Levels: Velvet Touch, Roulette, Final Stage (big
    games), Conductor, The Maestro.
- **How a specialty works:**
  - Challenges count career totals, awards, history and new counters
    (`career.legends.prog`: skill moves, free-kick goals, penalties, league
    titles, finals and continental titles).
  - A specialty opens after a match or at season end once all three are done.
    It sends a message and news. The first one opened becomes active.
  - Only the active specialty earns mastery XP and uses its levels. XP comes
    from what fits the legend (Ronaldinho: skill moves, assists, free-kick
    goals). Mastery levels are at 50, 140, 280, 480 and 760 XP.
  - Level 1 is a passive; 2 the signature move (a button in matches, tiered
    up at levels 4 and 5); 3 a live effect with a condition, shown as a badge
    like the D36 instincts; 4 a passive and, for two legends, a free-kick
    style; 5 a legend perk that stays once mastered, whichever specialty is
    active.
  - The Specialty skill tree has a row of five perks per legend (1 to 3 SP,
    from level 4 to 20). Each row is locked until that specialty opens.
  - Each legend has an original 16×16 emblem (a ball and star, a crown, a
    fiery ball, a shield, a spinning ball), not a likeness.
- **Screens:**
  - a Specialty phone app with a badge for newly opened legends;
  - the Specialties screen: five cards and a detail panel with challenges and
    bars, or mastery and levels, "Make X active" and the skill-tree row;
  - a "Specialties ★" button on the Persona screen;
  - the help screen describes free kicks and specialties.
- **Save:** `career.legends` {prog, open, active, xp, seen}. Older saves get
  their title, final and continental counts from their trophies, so a
  league title already won counts towards Henry.
- **Why:** free kicks are the set piece players most want to take
  themselves, and the D41 free kick was only a restart. The specialties give
  long-term goals that reward a style of play, the way the five named players
  are remembered. They add a skill branch and a persona-like system without
  replacing either.
- **Files:**
  - new: `legends.js`;
  - changed: `matchplay.js` (free kicks, wall, legend moves), `logic.js`
    (save, challenges, mastery after matches and trophies, effects, tree
    locks), `trees.js` (Specialty tree), `persona.js` (phrases), `psicons.js`
    (emblems), `phone.js` (app), `game.js` (Specialties screen, free-kick
    keys, full-time notes, help), `treeview.js` (back to Specialties),
    `index.html`, `source.html`;
  - `tests/logic.test.cjs`: three new tests and the icon test extended.
- **Later change:** D43 moves the Specialty tree out of the Skills app into a
  tree per legend (its first row is these perks, with 15 more unlocks), opened
  from a darker Specialties screen.

## D43 — Football Striker: a tree for each legend and a darker Specialties screen (added 2026-12-28)

**Decision:** At the user's request, with a screenshot of another game's
specialization screen as a guide ("Can u make the specialty screen look kind
of like this … when I click on the skill tree tab button on the specialty
screen it takes me to a separate skill tree tab (that's not on the skill tree
app) … add like a lot of more thing to each specialty skill tree like jerseys
for street wear and skill moves and like a whole bunch of other stuff"):
- **The Specialties screen** takes the screenshot's layout, not its names,
  text or art:
  - a dark screen with a list of the five specialties on the left: title,
    legend and a lock, or mastery and "Active" once unlocked; the selected row
    has a teal border;
  - under the list: "Only one can be active at a time." in teal;
  - on the right, a panel with the title in capitals, "Inspired by …" in teal,
    the blurb, the signature move and what it does, and then either "Unlock
    criteria:" (each challenge with the current number in yellow and the
    target in grey) or the mastery bar, the next level and what earns XP;
  - a large pixel portrait drawn with the game's own `A.portrait` at ×5 in the
    legend's colours, grey while locked; a lock tab (or the emblem) in the
    corner;
  - two buttons under the panel: "Locked" / "Make X active" / "Active", and
    "X's skill tree".
- **Each legend has its own skill tree,** on a new `legendtree` screen
  opened only from that button. The Skills app is back to eight trees; the
  shared Specialty tab is gone. The tree uses the same board as the Skills app
  but dark, in the legend's colour, with a banner (emblem, "Inspired by …",
  mastery, how many are unlocked), no tabs, and Q / E to go to the next
  legend. Back returns to the Specialties screen on that legend.
- **20 unlocks per legend, in six rows:**
  - Perks: the five D42 perks (ids unchanged, so D42 saves keep them).
  - Signature: "<move> Recharge" (1.5 s less to recharge, mastery 2) and
    "<move> Power" (+20% range, stun, reach and duration; mastery 3), and a
    sponsor deal in the legend's image (mastery 4).
  - Skill moves: three, usable in any position once unlocked and equipped at
    once if a slot is free. Five are new and only here: Samba Shuffle
    (Ronaldinho), Bridge (Henry), Stutter Step (CR7), Shoulder Drop (Ramos)
    and Heel to Heel (Zidane); the rest are existing moves.
  - Street wear: two jerseys (home and away colours, plain, striped or with a
    sash) and two more items (track tops, a hoodie, a bomber, hats, shades, a
    chain, a linen shirt, a watch). Ten new jerseys in all: a short-sleeved
    football shirt with a trim collar and cuffs, a number on the back, drawn
    in the walker (all four directions), portrait and icon.
  - Celebrations: two, used at once and kept in the list (Samba dance, Hang
    loose, Lean on the post, Statue pose, Spin and land, Calm down, Badge
    thump, Roar to the crowd, Quiet walk, Kiss the ball).
  - Kit and gear: a match accessory (headband, snood, gold boots, captain's
    armband, long sleeves), signature boots with a 4% effect (five new boot
    colours), and memorabilia for the home (a framed shirt, a signed ball, a
    golden boot, a framed armband, a print; +5 or +6 style, mastery 5).
  - Costs 1 to 3 SP, levels 2 to 18; some also need a mastery level, shown
    in the requirements and as "Reach X mastery N".
  - Items are in `shop.js` with a `legend` field; no shop sells them. The
    wardrobe pages its lists six at a time, marks them "Specialty", and fits
    15 pairs of boots.
- **Boot effects now apply.** Boots have shown an effect ("Ball stays 2%
  closer") since D16, but it was never added to your effects. It is now, for
  the pair you wear.
- **Why:** the user asked for the screen to look like the screenshot, for
  each specialty's tree to be separate from the Skills app, and for much more
  in each tree. Items, moves and celebrations reuse the wardrobe, move and
  celebration systems, so nothing new needs its own save field.
- **Files:** `legends.js` (rows, the 20 nodes, portraits, signature boosts),
  `trees.js` (one tree per legend, five moves), `logic.js` (what each unlock
  gives, the mastery lock, boot effects, legend moves in the move pool,
  `celebrations`), `shop.js` (30 items), `art.js` (jerseys, five boot colours,
  memorabilia icons), `treeview.js` (the dark legend mode), `game.js` (the
  Specialties screen and `legendtree` screen), `stores.js` (wardrobe paging,
  boots grid), `drills.js` (tricks for the new moves), `matchplay.js`
  (upgraded signature moves), `index.html`, `source.html`;
  `tests/logic.test.cjs`: three new tests and the D42 test updated.
- **Later change:** D44 replaces the ten common moves in these trees with ten
  moves of the legends' own, and gives all 15 an effect of their own in
  matches.
- **Later change:** D45 animates the ten legends' celebrations, shows each in
  its tree's detail, and adds a ninth Skills tree, Celebrate.

## D44 — Football Striker: legends' skill moves with effects of their own (added 2026-12-28)

**Decision:** At the user's request ("Make the skill moves for the specialty
skill trees better"), every skill move in a legend's tree is that legend's
alone and plays its own trick in matches. Until now every skill move,
these included, did the same thing in a match, scaled only by its stars.
- **15 moves, three per legend** (the D43 trees reused ten common moves;
  those are replaced by ten new ones):
  - Ronaldinho: Samba Shuffle (everyone within reach freezes; their tackles
    are weaker for 2 s), Cheeky Nutmeg (through the legs of the man in front,
    who turns the wrong way), Samba Lob (over his head, collected on the far
    side).
  - Henry: Bridge (the ball past one side of him, you round the other), Glide
    Turn (18% faster for 1.5 s and some stamina back), Open Up (a shot in the
    next 1.6 s is 40% truer).
  - Cristiano Ronaldo: Stutter Step (the man in front frozen longer, a burst
    past), Machine Chop (a sharp cut that beats those close; a lunge at you in
    the next 1.6 s is often a foul), Step-Over Strike (a shot in the next
    1.4 s is 35% truer and 10% harder).
  - Ramos: Shoulder Drop (the closest man knocked off balance; no tackle on
    you for 1 s), Iron Shield (no tackle takes it for 1.6 s, and the next pass
    is truer), Drag and Switch (a pass in the next 2 s is truer and loses
    nothing over distance).
  - Zidane: Heel to Heel (a sharp change of direction past those in front),
    Velvet Drag (past the closest man; tackles much weaker for 2.5 s), The
    Pause (stop on the ball, those around hesitate, and a pass in the next
    2.5 s is truer and firmer).
- **How they play:** the generic beat still happens first (the man close is
  stunned, a short burst), then the move's own trick. The knock-ons use the
  existing "ball only you can take" rule, so nothing new is animated: the
  D35 rule against skill-move clips stands.
- **Mastery:** while that legend is your active specialty, the move succeeds
  8% more often and its effect is 8% stronger for each mastery level (40% at
  level 5). The moves work in any position whether or not the legend is
  active.
- **Look:** the move's name shows big in the legend's colour (lightened so it
  reads on the grass), with a line under it ("Through the legs!", "Round
  him!", "Shoot now!"), a short trail in that colour behind the ball, the
  ring of a timed effect, and a stripe and stars in that colour on the match
  button. The tree describes what each move does.
- **Saves:** a move node unlocked before this change now teaches its new
  move; the common move it taught stays yours.
- **Files:** `trees.js` (the moves and what they do), `legends.js` (which
  moves), `matchplay.js` (`legendTouch`, `legendTrick`, shot and pass
  windows, weaker tackles, trail, buttons, the line under a big popup),
  `logic.js` (old saves), `drills.js` (tricks for the new moves),
  `treeview.js` (the tree's intro text), `index.html`, `source.html`;
  `tests/logic.test.cjs`: one new test.

## D45 — Football Striker: animated goal celebrations and a Celebrate tree (added 2026-12-29)

**Decision:** At the user's request ("Add a celebration animation for each
celebration and add a celebration skill tree"), every goal celebration is
now an animation of your player, played full screen when you score, and the
Skills app has a ninth tree, Celebrate. Until now a celebration was only a
name in the commentary.
- **30 animations**, one for each celebration: the eight standard ones (Knee
  slide, Backflip, Arms wide, Heart hands, Corner-flag dance, Calm shrug,
  Jump and spin, Point to the sky), the ten from legends' trees (D43), and
  the twelve from the new tree. Each is a list of keyframed poses (body turn,
  flips, cartwheels, jumps, travel, trunk lean and twist, head, arms and
  legs) over about three seconds. Hands that touch the body (a finger to the
  lips, a salute, a cupped ear, heart hands, folded arms, a ball to kiss)
  reach their spot by two-bone IK, so they land in the right place from any
  angle. Props: a corner flag, a goalpost, the ball, rising hearts.
- **The player is drawn in your kit and look:** a new `StrikerArt.player`
  paints a jointed outfield body (bare arms, socks and boots, your skin,
  hair and beard) from the pose, painted at 3 pixels a unit and drawn twice
  as big; frames are cached.
- **The scene:** after your goal the match waits (as for D40's cinematics)
  while a 3.3 s scene plays in front of the stand behind the goal: the crowd
  jumping, scarves and confetti in your colours, the boards, the
  celebration's name, the minute and the score. A tap or Space skips it;
  then the usual restart follows. Team-mates' and the other side's goals
  have no scene.
- **Setting:** the phone's Settings app has "Goal celebrations: full scene,
  short card or off". Short, or reduced motion, shows a still card of the
  celebration's key moment for 1.4 s; Off goes straight on.
- **The Celebrate tree:** four rows. Crowd (Fist pump, Cup the ear, Shush,
  Point to the fans), Swagger (Salute, Robot, Take a bow, Moonwalk) and
  Acrobatic (Airplane, Cartwheel, Belly slide, Front flip) unlock
  celebrations in order along each row (1 to 3 skill points, level 1 to 18).
  Showtime holds five perks: Encore (Mix: a different celebration you have
  for each goal), Crowd Fever (+15% stamina back when you score), Showboat
  (+80 followers a goal), Goal Rush (10% faster for 15 s of play after you
  score) and Main Character (+0.15 rating and +80 followers a goal).
- **Choosing:** unlocking a celebration puts it on, as in legends' trees.
  Each celebration's detail plays it in a small window with "Use it", and
  the Celebrate tab with nothing selected plays yours with arrows through
  every one you have (standard, legends', this tree's, then Mix).
- **Saves:** a new `settings` field {celebrate}; a saved celebration the
  career no longer has (or Mix without Encore) falls back to Knee slide.
- **Not changed:** dribbling skill moves still have no animation clips (D35);
  celebrations are a separate thing the user asked for.
- **Files:** new `football-striker/celebrate.js` (`StrikerCelebrate`: poses,
  scene, preview); changed `art.js` (`player`), `trees.js` (the tree and its
  perk texts), `logic.js` (celebrations from the tree, Mix, the perks, the
  setting, old saves), `matchplay.js` (`m.celeb`, the freeze, the perks,
  skipping), `game.js` (tap to skip; help text), `treeview.js` (preview,
  picker, Mix), `phone.js` (the setting), `index.html`, `source.html`;
  `tests/logic.test.cjs`: three new tests.

## D46 — Football Striker: the manager's office and a manager to talk to (added 2026-12-29)

**Decision:** At the user's request ("Add a building called office and that
building is the managers office. There will be a custom made manager AI where
u can discuss future topics like other players, transfers, contract
extensions and much more stuff involving football") every training ground
now has a second building, the Office, and inside it your club's manager,
who talks with you about your career and can change it.
- **The building:** a modern block beside the changing rooms in every
  city's training-ground block, on the map as "Manager's office". In your
  club's city it opens the office; elsewhere it says your own manager works
  in your club's city.
- **The manager is made up, not a real person:** a name, age, years at the
  club, favourite formation, a face and clothes (a suit or the club's
  tracksuit) and one of four coaching styles (Tactician, Motivator, Mentor,
  Old school), each with its own way of talking, motto and preferred plan.
  All of it comes from the club's id, so a club keeps its manager; academy
  players meet an Academy director instead. Real clubs and players are
  mentioned only through the game's own data (table, ratings, the league's
  invented scorers); the manager's words are invented.
- **Talking:** pick a topic (How am I doing?, Playing time, My contract,
  Transfers, Other players, Next match, Season target, Captaincy, The
  season, My position, Fitness, National team, About you) or type a question
  in your own words in a real text box. The manager works out what you mean
  from keywords and from names: team-mates, the league's scorers, any club,
  positions, game plans and numbers ("Is Liverpool watching me?", "What do
  you think of Novak?", "Should we press high?", "I will score 25 goals").
  Small talk, jokes and rudeness get answers too; nonsense gets a polite
  nudge with three topics. Answers follow from the career: ratings, form,
  role and how far you are from the first eleven, the weakest and strongest
  stats for your position, contract and market wage, offers and interested
  clubs, the table and the cups, the next opponent's form and danger man,
  injuries, cards and energy, the national-team route. Follow-up choices
  appear as buttons.
- **Built in, no online AI:** rules and phrase lists in the game itself, so
  it works offline, costs nothing, and the same question in the same week
  gets the same answer (tests can check it).
- **What talks change** (rules in `logic.js`):
  - Trust, 0–100 (starts at 50 with each new manager): +1 for the first
    visit in a week (up to 65), good match ratings raise it, poor ones and
    nagging or rudeness lower it, a transfer request costs 12.
  - Playing time: a bench or rotation player may get a promise of the next
    two starts (high trust and form), or a chance: on earlier off the bench,
    and a goal or a 7.5 rating earns the next three starts. A no costs a
    little trust. Once a week.
  - Next match: four game plans (High press, Hit them on the break, Keep the
    ball, Stay compact) with real match effects for the next club match;
    the manager recommends one from the opponent's strength and their style,
    agreeing with it adds trust, and below 30 trust the manager overrules
    you. The pre-match screen shows the plan.
  - Season target: a fair or a bold number of goals (an average rating for
    defenders), or your own typed number; meeting it at the season's end
    pays a bonus (double for bold) and reputation, missing it costs trust.
  - Transfers: tip one of three players from the manager's shortlist; when
    the window opens the club signs them or not (more likely with trust),
    and each signing from the last two seasons makes the team around you
    stronger (+0.6, up to +3). Ask to leave (after a confirmation) and offers
    are sure to come at the next window; take it back with "I want to stay".
  - Contract: the manager sends you to your club's board (the D33 talks)
    and, at 70 trust or more, puts in a word: one more round of patience.
  - Captaincy: 10 matches for the club, a starting place, 70 trust and no
    transfer request; the armband gives +10 reputation and a slightly
    stronger team, and is lost if trust falls below 40.
- **Saved state:** a new `career.office` {club, trust, log, asked, promise,
  plan, target, pitch, signings, listed, captain}; it is created on the
  first visit, reset when you join a club, and old or broken saves get a
  fresh one.
- **Files:** new `football-striker/manager.js` (`StrikerManager`: who the
  manager is, topics, understanding typed questions, answers) and
  `football-striker/office.js` (`StrikerOffice`: the office screen);
  changed `logic.js` (office state, plans, promises, targets, tips,
  transfer requests, captaincy, team strength, old saves), `world.js` (the
  building), `game.js` (the door, the screen, the text box, talks and the
  clubs list returning to the office, the pre-match plan), `style.css`,
  `index.html`, `source.html`; `tests/logic.test.cjs`: eight new tests.
- **Later change:** D47 makes the built-in manager understand much more
  (typos, follow-ups, several questions at once, direct answers) and, on
  the claude.ai page only, lets Claude answer typed questions.
- **Later change:** D48 gives every first-team club its real manager (name,
  coaching style, age and years at the club), with a made-up caretaker
  where the job was empty; academy directors stay made up.

## D47 — Football Striker: a smarter manager (added 2026-12-29)

**Decision:** At the user's request ("Make the ai more intelligent") the
manager in the office understands far more, in two layers.
- **A sharper built-in manager (everywhere, offline):** still rules and
  phrase lists in `manager.js`, with no network, now with:
  - Typos: a word the manager does not know is read as the nearest word
    he does (one letter off, two for words of 8 letters or more), from the
    topics' phrases, team-mates, the league's scorers, the legends and club
    names; common English words are left alone ("contarct", "Haland").
  - Memory of the talk this week (`career.office.ctx`): "why?" explains the
    last answer with its reasons (the overall gap to the first eleven,
    form, rating and trust; the opponent's strength behind a plan; the
    captain's requirements; the board's valuation…); "yes" takes the
    manager's suggestion (the recommended plan, signing the player he
    mentioned, opening contract talks, confirming a transfer request), "no"
    takes the way out, "tell me more" moves to the next useful topic, and
    "he/him/that player" means whoever was just discussed.
  - Several questions in one message (split on question marks, full stops,
    "also", "but", "and" + a question word): up to two answered; rudeness
    anywhere in it is answered as rudeness.
  - Direct answers by the shape of the question: your numbers (goals,
    assists, matches, rating, overall, wage, contract end, age, followers,
    caps), "do you trust me?", "will I start?" (yes, maybe or no, with the
    gap in overall points), predictions (the league from the table and the
    squads' ratings, the next match, the cup, Europe, relegation),
    comparisons (you, team-mates, the league's scorers, the legends, clubs),
    advice (what to train, naming the weakest detail of your weakest main
    stat and a legend who teaches it; how to score more; whether to leave;
    whether to join a club, from its level, your likely role there, the
    money and the manager's view), feelings (nervous, down, angry, happy:
    an answer in the manager's style and, for a worry shared, +1 trust once
    a week), the legends who coach in the game, your dream club (remembered
    in `career.office.dream` and mentioned later), a little football
    knowledge (offside, penalties, free kicks, formations, the best ever),
    bragging about a goal, and apologies.
- **Claude on claude.ai (optional):** on the claude.ai page, typed
  questions go to Claude through the artifact's `sample` capability; the
  first one asks the player to allow it and each answer uses the player's
  own Claude usage. Claude plays the manager from a prompt built in
  `manager.js` (`brainTurns`): the manager's character and style, rules for
  short spoken answers, the facts of the career right now (`brief`: stats,
  role, season, contract, interest and offers, promises and plans, the
  table, the next opponent, the squad, the league's scorers, fitness, the
  national team, the game plans, the legends) and the last 12 lines of the
  talk. Club decisions stay with the game's rules: Claude may call one tool,
  `office_decision` (playing time, game plan, season target, captaincy,
  transfer request or withdrawal, suggested signing, contract talks), which
  runs the same code as the buttons and returns the result and any buttons
  to show; a transfer request still needs the player's own press of "Yes,
  I want to leave". The answer streams into the manager's bubble, cleaned
  for the pixel font (`tidy`: plain quotes, no markdown or emoji, at most
  about 420 characters); a Stop button cancels it. A strip at the top of
  the chat says who answers and switches between Claude and the built-in
  manager (remembered in `localStorage` under `football-striker:brain`).
  Topic buttons always use the built-in manager (instant and free).
  Rudeness and a dream club are still noticed by the built-in ear.
- **Fallbacks:** without a claude.ai host (the GitHub Pages site, a
  downloaded file), when the player declines, when Claude is unavailable,
  busy, at the usage limit, refuses or fails, the built-in manager answers
  and a short notice says why; a decision Claude already made stands and is
  shown. The site stays static: nothing runs outside claude.ai.
- **Files:** `football-striker/manager.js` (the new understanding and
  answers, `brief`, `DECIDE`, `decide`, `brainTurns`, `tidy`, `notice`),
  `football-striker/office.js` (streaming bubble, the strip, Stop,
  fallbacks), new `tools/claude-manager-brain.js` (`StrikerOfficeBrain`),
  `tools/build-single-file.py` (includes it), `game.js` (help text),
  `tests/logic.test.cjs` (three new tests, two updated expectations). The
  artifact now declares `sample` alongside `db` and `user`.

## D48 — Football Striker: real managers and players at the other clubs (added 2026-12-29)

**Decision:** At the user's request ("Instead of using made up names for
managers and the players on the other teams use real player names from the
leagues") the other clubs now have real people, from a new data file,
`football-striker/people.js` (`StrikerPeople`).
- **The data:** for each of the 100 first-team clubs, the manager (name,
  birth year, first season at the club, and one of the four coaching styles
  of D46 that fits how they are known to work) and three attacking players
  (name, position ST/W/CAM/CM, birth year, and the word people call them by
  when it is not the surname: "Vinícius Júnior", "Lautaro", "Cucho").
  - Managers come from web searches in late December 2026 (league and
    season pages, club news); sources did not always agree, so this is a
    best effort. Players come from what was known around mid-2026, so
    summer 2026 transfers may be missing. The file says so at the top and
    holds `AS_OF = 'December 2026'`.
  - Three clubs had no confirmed manager (Boavista, New York City FC,
    Cerezo Osaka): the game shows a made-up "Caretaker manager" there.
  - A birth year of 0 means not sure (15 managers, 12 players): the game
    then shows no age rather than a wrong one.
  - Legends you train with who still play (Haaland, Salah, van Dijk, Kane,
    Mbappé, De Bruyne, Modrić, Messi, Pulisic, Hakimi, Son, Mané, Mitoma)
    are left out of club squads, so a name always means one person.
  - Within a league every player's key is unique and none clashes with a
    legend or a team-mate.
- **Where they appear:**
  - **The Golden Boot race (D41):** each club's two scorers are its first
    two real players. Your own club's rows show two of your made-up
    team-mates instead (`clubScorers`, fixed per club and season), so you
    never play beside a real person. Old saves keep their goals and get the
    real names (`realScorers` in `validate`).
  - **Live matches:** the other team's forwards wear their names (ST, W,
    CAM and CM slots by position). Shots, cards, offside calls and goals
    name them ("Arsenal score: Bukayo Saka."), and a goal scored by a named
    player is credited to that player's row in the scorers' table (a
    club's third forward gets a row of their own). Their best named forward
    takes their penalties.
  - **The office (D46/D47):** you talk to the club's real manager. The
    manager knows the league's players, your own club's (who are "not in my
    squad this season": the squad you play in stays made up), and players
    abroad (by full name, or a surname that is long, unusual and unique);
    typos and missing accents still work ("gyokeres"). The transfer
    shortlist and "suggest a signing" use real players with their real
    positions and ages. The match brief names the next opponent's
    forwards.
- **Your team-mates stay made up:** the user asked about the other teams;
  a real person in your own squad would be told what to do by you, praised
  or dropped, and appear in your scenes. The academies' U18 leagues keep
  invented names, which also keeps real minors out of the game.
- **Keeping it fair to real people:** in the game these people only play
  football. The manager's words, mottos and looks are the game's (never
  quotes); nothing is said about their private lives, health, families,
  politics or controversies; Claude, when it plays the manager on claude.ai,
  is told it plays "the game's version" of a real manager and follows the
  same rules. The unofficial-fan-game notice of D16 still applies.
- **Files:** new `football-striker/people.js` (loaded before `logic.js`);
  `logic.js` (`PEOPLE`, `yearOf`, `ageIn`, `leagueScorers`, `clubScorers`,
  real scorer rows, named goal credit, old saves); `manager.js` (real
  managers, caretakers, the players the manager knows, shortlist, brief,
  rules for Claude); `office.js` (nameplate, unknown ages);
  `matchplay.js` (names, commentary, `out.theirs`, penalty taker);
  `font.js` (ı); `index.html`, `source.html`; `tests/logic.test.cjs` (one
  test rewritten, three new).

## D49 — Football Striker: a World Cup every four years and the Ballon d'Or night (added 2026-12-29)

**Decision:** At the user's request ("Add a Ballon d'Or awards night and a
World Cup") the career has a World Cup in the summers of 2030, 2034, 2038…
(after seasons 4, 8, 12…, as season 1 is 2026/27), with qualifiers in the
two seasons before it, and an awards night after every season. Before this
there were only one-off international friendlies and a "World Player of the
Year" line on the season review.
- **64 nations:** the 18 you can play for, plus 46 others (`WC_EXTRA` in
  `logic.js`: name, region, rating and kit) so the draw is full. Every nation
  has a simple flag in `art.js`.
- **Hosts:** 2030 Spain, Portugal and Morocco, and 2034 Saudi Arabia, as
  announced (the three opening matches planned in South America for 2030 are
  left out). Later hosts are the game's pick: a different region each time,
  one of that region's top four, the same in every career.
- **Qualifying** (only with Call-Up, the Country tree node that already gave
  the internationals):
  - your nation and three others from its region (one from the top, middle
    and bottom thirds) play one match each: matchdays 1 and 2 in the
    international windows of the season before the World Cup, matchday 3 in
    the first window of the World Cup season;
  - first and second qualify; third plays a one-match play-off in the second
    window against a nation of similar strength from outside the group
    (penalties if level); fourth is out;
  - qualifiers replace the friendlies in those windows and are labelled
    ("World Cup 2030 qualifier · matchday 1 of 3", "World Cup 2030
    play-off", then "Warm-up friendly");
  - a host nation qualifies without playing;
  - matches you miss (no Call-Up, injured, or you let the week pass) are
    played without you, so your nation can still qualify.
- **The tournament** (the real 2026 format):
  - 48 nations: the hosts, your group's qualifiers, then each region's
    quota (Europe 16, South America 6, North and Central America 5, Africa
    9, Asia 8, Oceania 1) by rating with a little luck, then the best three
    left from anywhere. A quota leaves room for the two nations knocked out of
    your group, which never come back in.
  - The draw: four pots by rating, the hosts placed first in groups A, B and
    C; at most one nation per region in a group (two from Europe).
  - Three group matchdays, then the top two of each group and the best eight
    third-placed teams go into a round of 32 (no tie between two teams from
    the same group), the round of 16, quarter-finals, semi-finals, and the
    final with the third-place match the same day. Eight days, 13 June to
    19 July. Hosts get a small boost; the other grounds are neutral.
  - **You play** your nation's matches if you have Call-Up and are not
    injured or banned: kick off from the World Cup screen, in your nation's
    kit, in the summer evening. A red card bans you from your nation's next
    match. Otherwise you watch: each match is simulated, one day at a time
    or straight to the final. The camp before the tournament heals two weeks
    of an injury, and four or five days pass between matchdays.
  - **What it gives:** a share of your wage for each round won (six weeks'
    wages for the title); winning it in the squad adds "World Cup 2030" to
    your trophies, +80 reputation, 5 skill points and 20,000 followers.
    Tournament awards: the Golden Boot (at least 5 to 8 goals, set per
    tournament), the Golden Ball (a finalist with at least five matches and
    an average of 7.8 or more) and the Best Young Player (21 or under, three
    matches, 7.3 or more).
- **The Ballon d'Or night** (every summer, after the World Cup when there is
  one; in real life the ceremony is in the autumn, but here it closes the
  season so it never interrupts one):
  - **Your place** uses the formula of the old World Player vote (D41:
    average rating, goals, assists, titles, reputation; professionals with
    at least 40% of the league matches), now counting World Cup goals and
    assists and a World Cup won as three titles. Thirtieth or better is a
    nomination. The top three get awards: the Ballon d'Or (+60 reputation),
    or 2nd or 3rd (+20).
  - **The other 29 nominees are real players** from `people.js` (D48),
    ranked by their club's strength, role, age, a little luck that changes
    each year, their league goals when they play in your league, and +4 for
    your league's champions. Your own club's real players are left out (your
    squad stays made up). Coaching legends (Haaland, Mbappé, Kane and the
    others of D48) are not in club squads, so they are not nominated.
  - **The scene:** nominees walk the red carpet outside a Paris theatre in
    their best suit from the clothes shop (the Tuxedo first, which is now
    what its "Ballon d'Or gala" description meant), with photographers'
    flashes. In the hall: curtains, spotlights, a big screen and the trophy;
    the nominees from 30th to 4th, three pages; then 3rd, 2nd, a pause and
    the winner, with gold confetti. A winner chooses a speech (thank the
    team: +8 office trust; the fans: +15,000 followers; the family: +10
    reputation; "I want more": +10 form; each also +10,000 followers).
    Players who are not nominated, and academy players, watch it live on TV
    at home. Any part can be skipped.
- **The summer:** when the season ends, the review's right side shows a
  Summer panel before the transfer window: the World Cup card (in its
  years) and the Ballon d'Or card, each with a way to skip. The transfer
  window opens when both are done. The review lists the Ballon d'Or and the
  World Cup first. An unfinished World Cup is played out when the new
  season starts.
- **Names:** "World Cup" and "Ballon d'Or" are used as names only, as the
  user asked: no official logos or emblems, and the trophies are drawn as
  the game's own (a gold ball on a plinth; a plain gold cup with two
  handles). The unofficial-fan-game notice of D16 still applies.
- **Saves:** new fields `wcq` (qualifying), `wc` (the tournament) and
  `gala` (the night), checked on load and dropped if broken; old "World
  Player of the Year" awards become "Ballon d'Or".
- **Not included:** continental tournaments (the Euros, the Copa América and
  others) between World Cups; a possible follow-up.
- **Files:** new `football-striker/summer.js` (`StrikerSummer`: the World
  Cup screen and the Ballon d'Or night, loaded before `game.js`); `logic.js`
  (nations, qualifying, the tournament, the Ballon d'Or, `summer`, saves);
  `game.js` (the Summer panel, World Cup matches, labels and result lines,
  help); `art.js` (43 new flags); `index.html`, `source.html`;
  `tests/logic.test.cjs` (one test changed, eleven new).

## D50 — Football Striker: a CROSS button in matches (added 2026-12-30)

**Decision:** At the user's request ("Add a cross button", then "Cross the
ball in matches") live matches have a third action next to PASS and SHOOT.
Before this, crossing was only a training drill (D14); in matches a wide
player could only pass along the ground, lob the ringed team-mate or shoot.
- **Controls:** a CROSS touch button (below PASS, right of SHOOT, clear of
  the skill column) and the L key (C works too). It is lit only with the
  ball in the other half; elsewhere it is dimmed and pressing it says "Get
  into their half to cross". No gamepad button: the shared input layer has
  one action button, already PASS.
- **Target:** the team-mate in or near the box that the stick points at
  most, weighed by how free he is and how close to goal (never the keeper);
  with nobody there, the space by the penalty spot. A gold dashed ring marks
  it while you have the ball, or a gold arrow at the edge of the screen when
  it is off the screen.
- **Delivery:** whipped in, quicker and flatter than a lofted pass, timed to
  come down at head height where the team-mate is running; within about
  eleven metres it is a low cut-back along the ground. Accuracy comes from
  Crossing and from the delivery perks that already slowed the drill's
  marker (Whipped Cross, Byline Cross, Early Cross, Overlap, Switch Play,
  Long Ball, Aerial Threat), whose labels now say they also make match
  crosses truer.
- **Runs:** with you wide in their final third, the striker attacks the near
  centre of the box, the far winger the back post and the far midfielder the
  edge of the box; the winger on your side stays wide.
- **The finish:** a team-mate who meets it within about 24 metres of goal heads
  it (high ball) or volleys it (low) first time at the corners, mostly away
  from the keeper; the defender with him can win a high ball and head it
  clear. Met first time, the keeper is slower to react, more so off a better
  cross. A defender who gets to it first heads it away; a keeper claims it
  in his box as before. A goal from it is your assist.
- **Balance** (a staged attack, nobody closing you down, 300 crosses per
  level): with Crossing 40, 70 and 95, 4%, 6% and 15% of crosses became
  goals; about two-thirds were met by a header or volley.
- **Files:** `matchplay.js` (cross, box runs, the finish, headed
  clearances, the button and ring, `StrikerMatch.cross`/`canCross`);
  `game.js` (L and C keys, the pre-match card, help); `trees.js` (perk
  labels); `tests/logic.test.cjs` (four new tests).

## D51 — Football Striker: team-mates run with the play (added 2026-12-31)

**Decision:** The user said the team-mates "are really slow". Measured on
the right wing, sprinting with the ball, you went 148–173 px/s while your
forwards followed at 87–126: off the ball every AI player moved at 82% of
his pace (a jog) and carried the ball at 86%. Now:
- your team-mates are 6% quicker than players of the same rating on the
  other side (`MATE_PACE`);
- a team-mate whose spot is more than 70 px away runs to it: at 112% of his
  pace up with your team's attack (`MATE_RUN`), at full pace back when it
  breaks down (`MATE_BACK`); near his spot he still jogs;
- a team-mate on the ball carries it at full pace (`MATE_CARRY`).
The other side is unchanged. In the same run the striker and the far winger
now follow at 147–160 px/s. Over 24 first halves played by the AI alone
(you standing still), goals went from 4–18 to 7–21 and shots from 24–99 to
32–94.
- **Not included:** the bigger goals and team-mates shooting at an open goal
  instead of passing, asked for in the same message; that work was stopped
  before it was made. **Later change:** D52 made both.
- **Files:** `matchplay.js`; `tests/logic.test.cjs` (one new test).

## D52 — Football Striker: bigger goals, and team-mates who finish your passes (added 2026-12-31)

**Decision:** At the user's request ("Make the goal posts bigger and make it
easier to make assist since for some reason the other player will get an
open goal but will decide to pass it"), in matches:
- **The goal** is 96 px wide and 30 high (`GOAL` 48, `BAR` 30), up from 76
  and 24; a real goal to this pitch's scale would be about 90 by 30. The
  net, the keeper's ground, shots' aim, penalties, free kicks (whose view
  keeps the goal the same width on screen, so the wall and the keeper look
  smaller against it) and crosses all follow the two numbers. The training
  drills keep their own goals.
- **Team-mates on the ball near goal** (your side only) look at the chance
  (`shotChance`): within 300 px, with the goal in view and no defender in
  the way, it is "clear"; with the keeper down, diving, behind the ball or
  more than 43 px to one side of the line from the ball to the middle of
  the goal, it is "open".
  - An open goal is shot at at once.
  - A clear chance is shot at, checked every 0.12–0.3 s instead of every
    0.35–0.8 s; unmarked and still more than 170 px out he carries it closer
    first. He does not pass it, not even to you when you call for it.
  - Before, he shot only three times in ten at each look and otherwise
    dribbled or passed: within two seconds, with a defender near, 52% shot
    (65% with the keeper out of the way).
- **Their finishing:** your team-mates aim at the side away from the keeper
  (eight times in ten), nearer the corner, harder (470–650 px/s) and lower.
  Within 4 s of your pass the keeper is slower to their shot (`ASSIST_SLOW`,
  0.22, as a special shot's `slow`), so the assist you set up goes in more
  often. The other side shoots as before.
- **Measured** (headless, a team-mate 130–220 px out with the ball and a
  defender near, 150 tries each): with the keeper out of the way, 150 shots
  and 137 goals (before: 112 shots, 101 goals, 5 passes); with the keeper
  set, 150 shots and 8 goals; just after your pass, 150 shots and 48 goals
  (before, without the aid: 84 shots, 21 goals, 9 passes). Your own shots
  from the box at a random height and power: 9–11% scored, up from 7–11%.
  24 first halves with you standing still: 17–29 goals (10–24 before).
  Crosses (staged, D50) at Crossing 40, 70 and 95: 6%, 7% and 19% goals;
  the header's keeper delay was trimmed to `.06 + 0.2 × quality` to keep
  that near the D50 figures.
- **Files:** `matchplay.js` (goal size, `shotChance`, team-mates' decisions
  and finishing, `GOAL` and `BAR` exported); `tests/logic.test.cjs` (three
  new tests).

## D53 — Football Striker: a music list on the phone (added 2026-12-31)

**Decision:** At the user's request ("Can u add a music list / Include these
songs …"), the phone has a **Music** app (on every phone, after Garage on the home
screen) holding the user's list, in their order:
1. Pain, PinkPantheress (to hell with it, 2021)
2. The Largest, BigXthaPlug (Take Care, 2024); the user wrote "Largest"
3. Ni\*\*as in Paris, JAY-Z & Kanye West (Watch the Throne, 2011), the title
   starred as the user wrote it
4. Sugar on My Tongue, Tyler, the Creator (CHROMAKOPIA, 2024)
5. 90210, Travis Scott ft. Kacy Hill (Rodeo, 2015)
6. Pink + White, Frank Ocean (Blonde, 2016)
7. Father Stretch My Hands, Pt. 1, Kanye West (The Life of Pablo, 2016)

**The recordings are not in the game.** They are copyrighted, and the game
must stay free, static and offline with nothing to download from a backend
(AGENTS.md), so it carries no audio, lyrics or sound-alikes of them. Instead:
- **Your copy:** each song takes an audio file from the player's device (`+`,
  "Add your copy"); it plays from the list, and goes on in the city, at
  training and in matches. More songs of the player's own can be added (up to
  30). Files stay on the device in IndexedDB where the browser allows, never in
  the career or save codes, so a save code stays small and holds no music.
- **Find it:** opens a YouTube search for the song in a new tab, to listen or
  to find where to buy it. Inside claude.ai the new tab may be refused; the
  app says so.
- **Player:** play/pause, previous (back to the start first, after 3 s), next,
  volume in tenths; at a song's end the next song with a file plays, round the
  list. A short "Now playing" note shows, except in a match or a drill.
- **Gestures:** a file picker, a new tab or the first sound start inside the tap
  or key that asked for them: for a touch, on the click after the finger lifts.

**Help** now has two pages of six blocks: with the World Cup block (D49) the
Matches block had been drawn below the screen; Music joins it on page 2,
where a block has room for its whole text.

**Files:** `music.js` (new: the list, the player, its storage); `phone.js`
(the Music app, its icon and screens); `game.js` (Help pages and the Music
entry); `index.html` (loads `music.js` before `phone.js`); `source.html`;
`tests/logic.test.cjs` (three new tests); `docs/GAME_DEVELOPMENT.md`.

## Maintaining this record

For a new decision, add a stable D-number, date, choice, reason, affected files
or contracts, and validation implications. For a changed decision, explain what
supersedes it and why; retain the rationale. Update the development guide and
verification record in the same change. Routine fixes that preserve a decision
do not need an invented architectural decision entry.
