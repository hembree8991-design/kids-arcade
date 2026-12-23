# HANDOFF — Kids Arcade Session Log

> **Rule:** After every work session, update this file (latest session at the top) and `git push origin main`.

## Current Project State
- **Status:** Scaffold complete and playable. **Canopy Dash (Savanna) uses custom art**: 4 modular savanna backdrop panels (shuffled A→C→B→D sequence), 6-enemy Zachbot roster (walker/porcupine/vine/drone/turret/net-gunner, chroma-keyed, measured frames), grass tiles, vine crates, thorn bushes. Hero + prop + old beetle art is **lost** (see Session 4) — fallback recipes keep everything playable. Other worlds still placeholder.
- **Repo:** https://github.com/hembree8991-design/kids-arcade (private), branch `main`.
- **Run it:** double-click `start-arcade.bat` → http://localhost:8000
- **Working copy:** `C:\Users\hembr\OneDrive\Documents\GitHub\kids-arcade` (has the art). `C:\Users\hembr\kids-arcade` is a *different* project (`game-main`) — do not touch it.

### What Exists
- Navigation shell: hub → 3 world maps → game overlays, pause menu, parent settings (hold-lock gate, export/import), multiplayer hero select.
- Core systems: `input.js` (gamepad/kb/mouse, remappable), `sprites.js` (**sprite-sheet frames + green-screen chroma-key with edge de-spill/fringe erosion, per-asset fallback**), `audio.js`, `store.js`.
- 14 mini-game stubs: Dora (4), Kratts (5 + Canopy Dash w/ split-screen + 3 ASCII levels), MSB (4 zone missions, gated labs, dodge, sticker lab, bounce).
- Canopy Dash Savanna art wiring: `assets/background/platformer/savannah/mod_{a_plains,b_baobab,c_rock_mounds,d_watering_hole}.jpeg` (4 modular panels, parallax @0.35, 1.6× zoomed, bottom-anchored, drawn in shuffled deterministic order A→C→B→D — no mirror seams), `assets/enemies/{zachbot_walker,zach_rotor_drone,snap_trap_vine,spiked_porcupine_bot,zachbot_turret,net_gunner_zachbot}.jpeg`. Frame rects in `SPRITE_MANIFEST` are measured, not guessed.
- Custom art dirs (`assets/background|characters|enemies|platformer_props`) are gitignored like `assets/private/` — art stays local, placeholders cover other machines.
- Physics: coyote time, jump buffering, variable jump height, stomp→squash frames, solid crates.

### Known Gaps / Next Up
1. Caverns/Fortress levels (2, 3) still flat-color + placeholder — needs its own art pass or prop-sheet repurposing.
2. Crate breaking/supply-crate pickup logic (crates are solid but inert); warp tree `P` not rendered/usable yet.
3. Zach Sky Fortress boss (Easy 3-hit OFF Switch / Hard 3-phase).
4. Split-screen cameras; two-player Rescue Bubble partner drift.
5. Enemy attack behaviors not wired yet: net-gunner projectiles (fire poses exist in sheet), turret torpedo firing (torpedo frames in sheet), drone zap telegraph, porcupine curl-ball. Currently all enemies are stomp-only.
6. Hero + prop + old beetle art files are missing (lost); fallback recipes render until art is regenerated. Meerkats + beetle are retired from the roster.
7. Chroma-key frames could be auto-trimmed per-frame for tighter sprite boxes; hero draw size (42×48) may want tuning vs 40px tiles.

---

## Session Log

### 2026-12-23 — Session 4 (Wild Kratts reskin: modular savanna bgs + Zachbot enemy roster)
- **Repo moved:** working copy is now `C:\Users\hembr\OneDrive\Documents\GitHub\kids-arcade`; the old `...\Documents\kids-arcade` copy was deleted after confirming nothing unique was left in it. `C:\Users\hembr\kids-arcade` is an unrelated project — untouched.
- **Lost art:** hero sheet (`kris_martin/Gemini_..._7e6d20958208c4a8.jpeg`), savanna props sheet, and old beetle/meerkat sheet are gone (searched disk + OneDrive + recycle bin). Game stays fully playable via `sprites.js` fallback recipes — added `fb:` recipes for both heroes and the crate so even those draw cleanly. User confirmed: don't pursue recovery.
- **Modular backgrounds:** 4 new Gemini panels (2688×1512) renamed to `mod_a_plains / mod_b_baobab / mod_c_rock_mounds / mod_d_watering_hole.jpeg`. Replaced the mirror-tiled `savanna_bg_far/mid/near` entries with `savanna_panel_a..d`; engine draws them bottom-anchored, 1.6× zoom, parallax 0.35, in shuffled deterministic order **A→C→B→D**. Panels have flat grass/sky edge buffers and a locked ~45% horizon so seams blend without mirroring.
- **New enemy roster (1:1 Mario archetypes):** `zachbot_walker` (Koopa/heavy walker), `spiked_porcupine_bot` (Spiny), `snap_trap_vine` (Piranha Plant), `zach_rotor_drone` (Paratroopa flyer), `zachbot_turret` (cannon; torpedo frames reserved), `net_gunner_zachbot` (Hammer Bro; fire poses reserved). Meerkats retired. All frame rects **measured programmatically** (Python/PIL non-green masks + row-band/column-gap segmentation; merged cells split with upper-zone bboxes; vine frames share the ground-line baseline; ground enemies' frames bottom-trimmed to the foot line).
- **Engine (`games-kratts.js`):** `ENEMY_KINDS` table maps level chars → type/size/behavior — `E` walker, `e` porcupine, `V` vine (still), `D` drone (fly: sine bob + fixed 90px leash, ignores ledges), `T` turret (still), `N` net-gunner (patrol). Per-type draw sizes bottom-anchored at hitbox bottom; squash uses each sheet's downed frame; stationary types keep facing right.
- **Levels:** `tools/gen-levels.js` legend + placements updated (mixed roster across all 3 levels) and `levels/*.json` regenerated. Level JSON legend now names each enemy type.
- **Hygiene:** added `.gitattributes` (`* text=auto`, `*.bat text eol=crlf`, binaries listed) — the 18 "modified" files from CRLF/LF noise now show clean. New art stays gitignored in `assets/`.
- **Verified in browser:** all 6 sheets chroma-process and render (test canvases); in-game saw walker patrol, stationary turret, porcupine patrol, vine mid-snap + stomp scoring, drone hovering at altitude; panel seams blend; level completable end-to-end with no console errors (only pre-existing 404s for lost art).

### 2026-12-20 — Session 3 (art polish pass from playtest feedback)
- **Background zoom:** savanna parallax drawn at 1.6× viewport height, bottom-anchored (crops sky) — scenery reads close instead of tiny/distant.
- **Grounding fix:** discovered the grass "tile" art is actually a tapered island chunk — tiling it vertically left dark gaps between ground rows. New approach: ground cells filled with solid dirt (`#9c6b38` + edge shading), with the grass art drawn only as a `cap` strip (new manifest frame) on exposed ground tops, poking 8px above the surface line so feet sink into grass instead of hovering. Enemy/player sprites all bottom-anchored at hitbox bottom with foot-line-trimmed frame rects.
- **Idle animation:** sheet has no true standing pose; located an unused feet-planted "ready/sneak" pose (sheet x≈0.673–0.761, rows 2 & 4) and made it the `idle` frame for both heroes, plus a gentle ±1.6px breathing bob (`idleT` timer in player state).
- Also: enemy hitbox 42×40 (was 42×30) with bottom-anchored 40px sprite draw; ledge-probe flip logic fixed to test just below the feet; thorn bushes sit 2px lower to rest on tiles.
- Verified in browser: zoomed bg, flush ground, grounded feet, ready-pose idle.

### 2026-12-20 — Session 2 (custom art integration for Canopy Dash)
- Switched working copy to the OneDrive folder (user's art lives there); same remote/branch.
- `js/sprites.js` rewritten: sheet support with 3 spec forms (even N-cell division, explicit per-frame rects, static), green-screen chroma key tuned to the actual sheets (pure-green bg ~rgb(10,252,0), strict thresholds so Chris's olive vest survives), edge de-spill + 2-pass fringe erosion. Fixed critical bug: `frameRegion` read sheet dims from the manifest entry instead of the cache → all frames were sub-pixel no-ops; sheet canvas now attached to manifest entry at load.
- Frame rects measured programmatically from pixel content (Python), not eyeballed: Chris run 8 cells + jump/fall/crouch, Martin likewise, beetle 5 walk + stomp, meerkat 7-frame cycle, thorn 4 variants, crate intact/shake/broken, grass tile.
- `js/games-kratts.js` Canopy Dash: mirror-tiled parallax savanna background, animated hero (run/jump/fall/idle + facing flip), animated beetle walk + squashed stomp frame, grass-tile ground + thorn-bush decor, vine crates (now solid), coyote time + jump buffer + variable jump.
- Verified in browser: tiles/heroes/enemies/crates/bushes all render; jump/pit/damage/camera/parallax all working.
- `.gitignore`: new art dirs ignored with `.gitkeep` structure preserved.

### 2026-12-20 — Session 1 (initial setup + full scaffold)
- Created repo from scratch, git init on `main`, initial commit with folder skeleton + `.gitignore` (private assets ignored, `.gitkeep` dirs preserved) + `start-arcade.bat`.
- Saved master design doc as `AGENTS.md`.
- Built full Option B scaffold: HTML shell, 3-theme CSS, core JS modules, 14 game stubs, 3 generated ASCII levels, MSB content JSON.
- All JS syntax-checked; all assets verified serving 200 via local server.
- Created **private** GitHub repo `hembree8991-design/kids-arcade` and pushed `main` (2 commits).
