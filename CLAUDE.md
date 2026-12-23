# Tabularis Run

A Super Mario-style browser platformer themed after **Tabularis**
(https://tabularis.dev — open-source AI-native database client,
github.com/TabularisDB/tabularis). The game exists to **drive visibility to
Tabularis**: every change must preserve the marketing hooks (see below).
Live at **https://game.tabularis.dev** (own subdomain, static hosting,
`CNAME` file included for GitHub Pages).

## Hard constraints

- **Vanilla JS + Canvas, zero runtime dependencies.** The source is plain
  ESM and MUST stay runnable without a build (the whole test suite serves it
  raw). Vite is the only dev dependency: `pnpm dev` (dev server),
  `pnpm build` (production bundle in `dist/`), `pnpm preview`. Do not add
  runtime packages or frameworks.
- **No external assets.** All pixel art is procedural (char-grid sprites in
  `js/sprites.js`), all audio is WebAudio chiptune (`js/audio.js`). PNGs in
  the repo (`og.png`, `icon-*.png`) are *generated* from test pages — never
  hand-edit them, regenerate instead. **One sanctioned exception:** the
  official Tabularis brand logo (the isometric "T") is inlined in
  `sprites.js` as a tiny 32×32 pixelated PNG data URI and drawn by
  `drawLogoPixel` (smoothing off). It's the real brand mark, not gameplay
  art; regenerate it by downscaling `logo.png` from the tabularis-website
  repo. `drawLogoCube` (fully procedural) stays as the load-time fallback.
  **Second exception:** optional reskin sheets in `public/added_assets/`
  (kid photos, Zachbot enemies, savanna panels) are green-screen JPEGs
  chroma-keyed at runtime by `charskin.js`/`enemyskin.js` — opt-in only, and
  every failure path falls back to the procedural art, so the smoke bot,
  share card and offline play never depend on them.
- **Marketing hooks must survive every change:**
  - CTA links (tabularis.dev with `utm_source=tabularis-run`, GitHub star) on
    title / game-over / victory screens — both the HTML `#cta` bar and the
    on-canvas link texts (game-over/victory) are clickable hotspots
    (`drawTextLink`/`drawLinkButton` register rects in `linkHits`, opened on
    pointerdown; each carries its own `utm_medium`)
  - share button → 1200×630 score-card PNG (`js/sharecard.js`) via Web Share
    API, fallback download + caption to clipboard; caption links the game
    (`https://game.tabularis.dev?utm_source=share`)
  - OG/Twitter meta in `index.html` point to `https://game.tabularis.dev/`
  - SQL-flavored copy everywhere: `COMMIT;` flag, `ROLLBACK` on death,
    `BEGIN;` checkpoints, "did you know" product facts on the clear screen
- Game UI text is **English** (including overlays and hints); conversations
  with the maintainer are Italian.
- **Git: never add `Co-Authored-By` or other trailers to commits.** If one
  slips in, rewrite history and `push --force-with-lease`.

## File map

```
index.html        page shell: meta/OG, PWA links, CSS, touch UI, CTA, rotate overlay
vite.config.js    dev server + build config (target es2022, outDir dist)
public/           static assets copied verbatim to dist:
  manifest.json   PWA (display fullscreen, landscape) — iOS fullscreen path
  CNAME           game.tabularis.dev (GitHub Pages)
  og.png          social card → regenerate via test/og.html (1200×630 shot)
  icon-192/512    PWA icons   → regenerate via test/icon.html
  added_assets/   optional skin sheets (kid photos, Zachbot enemies, savanna
                  panels) — chroma-keyed at runtime; the game runs fine,
                  fully procedural, without any of them
.github/workflows/ci.yml  on push to main: validators + smoke bot, then
                  vite build + deploy to GitHub Pages
js/constants.js   palette, physics tuning, URLS, WORLDS, SOLID tile set
js/sprites.js     char-grid pixel art + procedural tiles + drawLogoCube +
                  drawLogoPixel (inline pixelated brand "T" logo)
js/audio.js       sfx + per-world music loops (frame-driven sequencer);
                  playSong(i,{transpose,tempo}) varies the theme per level
js/input.js       keyboard (multi-action keys) + touch buttons + gamepad polling
js/levels.js      12 levels via grid-builder DSL + validateLevels()
js/entities.js    Player, enemies, Boss, pickups, projectiles, particles
js/charskin.js    optional kid-character sheets (added_assets/*.jpeg):
                  runtime flood-fill chroma-key → extra CHARACTERS entries
js/enemyskin.js   ?skin=kratts: Zachbot enemy sheets + savanna backdrop
                  panels (added_assets/), same chroma-key pipeline, measured
                  fractional frame rects (resolution-independent)
js/game.js        engine: collisions, camera, interactions, background, render
js/main.js        app shell: state machine, screens, HUD, save, share, mobile
js/sharecard.js   score-card renderer (canvas → PNG)
js/analytics.js   Matomo: loads cookieless/anonymous on start if a build
                  injected VITE_MATOMO_URL/VITE_MATOMO_SITE_ID; bottom-right
                  opt-in banner upgrades to cookie-based measurement
test/             validators (node) + browser harnesses (chromium headless)
```

## Architecture notes

- `main.js` owns meta-state (lives, score, screens, persistence); `game.js`
  owns one loaded level. They talk via the `app` object (`addRows`,
  `addScore`, `setCheckpoint`, `onPlayerDead`, `onLevelClear`).
- Fixed 60fps timestep with an accumulator over `requestAnimationFrame`.
- States: `title → map (SELECT TABLE) → intro → play ⇄ pause → clear → …`,
  plus `gameover` and `victory`. Game over / victory return to the map.
  `title` also reaches `controls`, `about` (ABOUT TABULARIS: product
  blurb + clickable site link) and `chars` (SELECT CHARACTER).
- Level access keys (`js/codes.js`): 5-digit codes (only SHA-256 hashes
  shipped) map to a global level index; entered via the map's PIN pad or as a
  deep link `?code=NNNNN` (resolved on boot, jumps straight into the level and
  reveals it on the map). `levelForCode` is the shared resolver.
- Save: localStorage key `tabularis-run-v1` →
  `{ v: 2, unlocked: <0..11>, stats: { "world-level": { best: frames, plugins: [bool×3] } }, char: <id> }`.
- 4 selectable protagonists (`CHARACTERS` in sprites.js): TAB (default),
  PRIMARY KEY, CURSOR, TRIGGER. Selecting repoints `sprites.player` at one
  of `sprites.players[id]` (main.js `applyChar`), so gameplay, share card
  and OG image all follow automatically.
- Powers held at the flag carry into the next level: `onLevelClear`
  snapshots them into `app.carry`, `enterLevel` applies and clears it
  (one-shot — deaths and fresh sessions never re-grant). Creature powers
  live in `player.powers` (a `Set` of creature ids) and serialize as an
  array in the carry snapshot.
- Creature powers are pure buffs and never touch the damage chain
  (MCP → Index → Big → death). Mechanics: cheetah = top speed; owl = hold
  jump while falling (glide); kangaroo = one extra air jump per airtime;
  frog = higher jump; hummingbird = capped mid-air flutters; squirrel =
  wall jump; rhino = hold ↓+dir on ground (charge, smashes 'B' bricks and
  bowls over foes); turtle = hold ↓ while moving (shell slide, kills on
  contact); eagle = press ↓ mid-air (dive-bomb); elephant = stomp
  shockwave; lion = fire key without MCP (radial roar, skips bosses);
  chameleon = daemons stop dive targeting you.
- Creature FX are gated to active use only (`Player.drawPowerFx` in
  entities.js): owl glide wings only while falling, hummingbird wing-blur
  only for a few frames after a flutter tap (`flutterT` timer), kangaroo
  ring only after the air jump fires (`airJumpT` timer); frog kick dashes,
  squirrel kick-off arc (via the `wjT` timer), eagle swept dive wings,
  spinning turtle shell, rhino horn all stay. Cheetah / rhino charge /
  turtle slide spawn world-space `Streak` particles at the heels
  (`Game.streaks`, drawn before the player) instead of screen-space lines;
  the Index block glow is static (no pulse). Roar / stomp shockwave /
  power grants emit expanding `Ring` effects (`Game.rings`).
- Animal outfits (`js/animalSkins.js`): grabbing a creature power sets
  `player.outfit` to its id (latest wins, cleared on death, snapshotted in
  `app.carry` / restored in `enterLevel`). `Player.draw` recolors ANY
  sprite (photo kids + pixel heroes) through `getSuit(base, id)` — lazy,
  cached per character×creature: creature color blend + pattern (spots /
  feathers / plates / scales) over the original silhouette. Cosmetic only
  (powers still stack mechanically) and in-level only — char select and
  share card stay normal.
- Entity activation is by camera proximity (horizontal normally, vertical in
  climb levels).
- **Skins are opt-in layers over the procedural defaults.** `?skin=kratts`
  (persisted in localStorage `tabularis-run-skin`; `?skin=pixel` resets)
  swaps the enemy cast for the Zachbot sheets and the datacenter backdrop
  for savanna panels (`js/enemyskin.js`; horizontal levels only — vertical
  climbs keep the procedural server shaft). Kid-character sheets load the
  same way via `js/charskin.js`. Default deploys, tests and the smoke bot
  always see the procedural art.

## Tile legend (levels.js)

```
'#' ground   'B' brick   'b' used block   '=' one-way platform   '^' spikes
'H' climbable cable (hold Up/Down to climb; jump key detaches)
'?' coin block   'I' index block   'M' mcp block   'R' vertical-scaling block
creature blocks: C cheetah  O owl  J kangaroo  Q frog  Y hummingbird
  L squirrel  Z rhino  U turtle  E eagle  N elephant  G lion  V chameleon
'T' ssh tunnel top (warp)  '|' tunnel body   'o' coin   'F' commit flag
'K' BEGIN checkpoint   'S' start   'D' boss spawn   'p' hidden plugin
enemies: 'g' blob  's' slow query  'f' wisp  'v' drone  'w' daemon  'l' lock gate
```

Blocks `?/I/M/R`/creature letters are **solid** (in `SOLID`) — otherwise head-bumps never fire.
Warps: `T` tiles pair with `level.warps[i]` destinations in scan order.
Boss levels set `{ boss: true }`; the flag stays inactive until the boss dies.
Vertical levels set `{ vertical: true }` (camera, activation, validators and
the smoke bot all branch on it).

## Gameplay numbers (drive all level design)

- Jump: ~4.3 tiles high, ~4.4 tiles of flat-ground horizontal reach.
  **Max pit width 4** (wider needs platforms at the natural landing spot:
  a full-speed jump crosses row-11 height ~3.5 tiles out). **Max step up 4.**
- Vertical climbs: overlapping one-way platform spans, **rise 3, horizontal
  overlap ≥2 columns** — you jump up *through* the span above.
- Lock-gate passages are 1 tile (16px); player hitbox is 13px (15px when
  big) — never make the big hitbox ≥16px.
- Blocks need a standable floor 2–5 rows below them to be bumpable.
- Damage chain: MCP → Index → Big (Vertical Scaling) → death. Stomps judge
  "from above" using previous-frame positions (prevFeet vs prevTop) and
  *relative* vertical velocity so head-on closure can't read as a side hit;
  stomping an enemy that survives (bosses) grants 22 mercy frames so the
  lingering overlap can't hurt. Boss: stomp = 1 hp, MCP bolt = ¼.
- Boss arenas: while the boss lives, every 10s a `SkyDrop` parachutes in the
  next power tier the player is missing (MCP gun first), nothing if maxed.
- Boss sprites: W1 = SQLite hummingbird (no animal mascot, so the
  "light as a feather" logo → a tiny, fast, embedded-everywhere bird),
  W2 = MySQL dolphin, W3 = PostgreSQL elephant — all dedicated grids in
  sprites.js (`BOSS_HUMMINGBIRD` / `BOSS_DOLPHIN` / `BOSS_ELEPHANT`).

## Testing (run after ANY level/engine change)

```bash
pnpm test                         # = the three node validators below
node js/levels.js                 # data sanity (S/F present, warps, row lengths)
node test/validate-geometry.js    # pits/steps; vertical levels: BFS span chain
node test/validate-plugins.js     # plugins AND ?/I/M/R/creature blocks reachable
python3 -m http.server 8123 &     # serves RAW source (works without build); then:
chromium --headless=new --no-sandbox --enable-logging=stderr \
  --virtual-time-budget=200000 http://localhost:8123/test/smoke.html 2>&1 | grep LEVEL
# creature-mechanics harness (24 assertions, must end "0 failed"):
chromium --headless=new --no-sandbox --enable-logging=stderr \
  --virtual-time-budget=60000 http://localhost:8123/test/powers.html 2>&1 | grep POWERS
```

CI (`.github/workflows/ci.yml`) runs the same suite on every push to `main`
and fails unless the bot clears 12/12; on success it builds with Vite and
deploys `dist/` to GitHub Pages (repo setting: Pages source = GitHub Actions).

The smoke bot must report **12/12 CLEARED**. It is edge-aware and
coyote-aware on horizontal levels and switches to a span-climbing strategy on
vertical ones; it plays in "ghost mode" (immune to enemies, pits still kill)
so it validates traversability, not combat. Visual checks: screenshot
`test/shot.html?w=&l=&f=` (gameplay), `test/mapshot.html` (level select),
`test/endshot.html?state=gameover|victory&debug` (end screens; `?debug`
exposes `__app` so the harness can jump straight to the state),
`test/sharecard.html`, `test/og.html`, `test/icon.html`. The headless pattern
is `chromium --headless=new --no-sandbox --hide-scrollbars
--virtual-time-budget=N --screenshot=out.png <url>`.

`test/clipgen.html` regenerates the README demo GIF (`docs/demo.gif`): the
bot plays a few non-boss levels in ghost mode, frames are tiled into one
montage (480×270 × 150, 10fps × 15s), screenshotted once, then sliced with
ImageMagick and assembled by ffmpeg with a palette. Window-size must equal
the montage (`4800x4050`); first frame is gameplay, never a menu.

## Input

Keyboard (multi-action keys: ArrowUp = jump+menu-up), touch buttons, and
gamepads via the Gamepad API — `Input.pollGamepad()` is called once per
fixed step; standard mapping (stick/d-pad move, A/Y jump, B/X fire,
Start = confirm+pause — screens check confirm before pause — Select = mute).
The title menu has a CONTROLS screen listing all three schemes.

## Mobile

Touch UI shows on `(pointer: coarse)`; `?touch=1` forces it on desktop
(`body.force-touch`) for headless screenshots. d-pad ◀ ▼ ▶ (▼ = tunnels),
✦ fire, ▲ jump, pause/fullscreen stacked top-right. Canvas is edge-to-edge
(100dvh); first tap auto-requests fullscreen + landscape lock; iOS gets
fullscreen via the PWA manifest (add-to-home-screen). Portrait shows a
rotate-device overlay. Respect `env(safe-area-inset-*)`.

## Deployment

Repo: https://github.com/TabularisDB/game — every push to `main` tests,
builds and deploys to GitHub Pages automatically (set Pages source to
"GitHub Actions" once; DNS: CNAME record `game → tabularisdb.github.io`;
`public/CNAME` pins the domain). If embedded in tabularis-website use an
iframe with `allow="fullscreen"`. After changing share/OG URLs, regenerate
`public/og.png`.

Analytics (Matomo) is **off unless the build is fed secrets.** The deploy job
passes repo secrets `MATOMO_URL` + `MATOMO_SITE_ID` as
`VITE_MATOMO_URL`/`VITE_MATOMO_SITE_ID`; Vite inlines them into the bundle.
When configured, `js/analytics.js` starts Matomo in cookieless/anonymous mode
immediately (`disableCookies()`, GDPR legitimate-interest — counts plays, no
cookies, no personal data), then shows a bottom-right opt-in banner; clicking
Allow upgrades to cookie-based measurement (`setCookieConsentGiven`), Stay
anonymous keeps it cookieless. Same model as tabularis.dev's CookieConsent.
Raw source (no build) has no env → analytics stays off, so the test suite and
`pnpm dev` never track. Preview the banner with `index.html?consent`
(force-shows it even with no tracker configured).

## Content registry (keep in sync when adding things)

- 12 levels = 3 worlds (SQLite cyan, MySQL amber, PostgreSQL blue) × (3
  levels + boss). 3-3 "WAL ascent" is the vertical climb. Bosses: TABLE LOCK
  (3 hp), REPLICATION LAG (4), THE DEADLOCK (5) — W2+ throw orbs.
- 27 hidden plugins (3 per regular level) — `TOTAL_PLUGINS` in main.js.
- 47 bump blocks; one 'R' (Vertical Scaling RAM stick) per regular level, plus
  the 12 creature-power blocks (one of each per regular level, letters in the
  tile legend; `CREATURES` registry in constants.js is the source of truth).
- `FACTS` array in main.js: real product facts shown on clear screens.
- Background ambience lives in `Game.drawBackground`: parallax datacenter
  (rack skyline + LEDs, patrol drones, data conduits, motes; vertical levels
  get full-height server columns + riser cables). Keep alphas low —
  readability beats decoration. `drawBgMotif` adds a per-level layer keyed by
  `bgVariant` (= level index): 1 = binary rain, 2 = query-graph constellation;
  mote density also scales with the variant. With `?skin=kratts`,
  `Game.drawSkinBackground` replaces that decor on horizontal levels (four
  savanna panels, bottom-anchored at 0.35 parallax, shuffled A→C→B→D).
