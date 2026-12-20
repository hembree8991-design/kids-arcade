# Kids Arcade Web App — Complete Master Design Document (`AGENTS.md`)

## 1. Vision, Audience & Privacy
A local-first, single-page HTML/CSS/JS arcade web app for three kids in the universe of their favorite TV shows, mixing learning and non-learning mini-games with per-kid profiles, dual-controller support, full trackpad/mouse support, and a shared split-screen Mario-style platformer.

- **Profiles & Worlds:**
  - **Dora World (Age 2.5)**
  - **Wild Kratts World (Age 5 — Lucas; shared Mario-style platformer with Age 8)**
  - **Magic School Bus World (Age 8)**
- **UI Themes:** Distinct native show themes per world (Dora, Wild Kratts, Magic School Bus) with clean, simple CSS/layout shells so custom sprites drop straight in and carry the visual identity.
- **Privacy & Asset Rules:**
  - Custom 1:1 show sprites, family portraits, and ripped show audio live in `assets/private/` (gitignored).
  - Bold, cartoony, labeled canvas shapes live in `assets/placeholders/` so builds run without private art.
  - **Graceful Per-Asset Fallback (`js/sprites.js`):** Try loading each image from `assets/private/` first; on 404, fall back to its placeholder shape so finished sprites and placeholders can be mixed and matched piece by piece.
  - **Audio (`js/audio.js`):** Load custom ripped show clips from `assets/private/audio/`, with lightweight Web Audio synth fallbacks when a clip is missing.
- **Local Launcher (`start-arcade.bat`):** One-click script that starts a lightweight local server (`python -m http.server 8000`) and opens `http://localhost:8000` in the default browser to avoid `file://` CORS issues with JSON, sprites, and audio. Keeps the console window open so it is easy to close the server when done.

---

## 2. Navigation, Hub, Persistence & Settings
- **Screens:** `#hub` (3 large portrait cards + **Multiplayer** button + Parent Settings lock/gear icon), `#dora-map`, `#kratts-map`, `#msb-map`, plus mini-game overlays.
- **Hub Flow:** Always-open Hub with a persistent **Switch Kid** corner button; end-of-game screens show only **Play Again** and **Back to Map**.
- **In-Game Pause Menu (`Start`/`Menu` — `buttons[9]` only):** Ultra-minimal overlay with three large, controller-friendly buttons: **Resume**, **Restart**, and **Back to Map**. (`Select`/`Back` unbound.)
- **Parent Settings Modal (Hub Corner Lock/Gear Icon):**
  - Save Export / Import (JSON backup of `localStorage`)
  - `Canopy Dash` **3-Lives Mode** toggle (off by default; Rescue Bubble active)
  - `Canopy Dash` **Boss Difficulty** toggle (**Easy** default / **Hard** 3-phase)
  - Separate **SFX** vs. **Music** volume sliders for ripped audio clips
  - Global & per-game controller button inspection / remapping
- **Persistence (`localStorage`):**
  - Profile store: `kids_arcade_v1_profile_<kidId>` (high scores, bound `controllerIndex`, button bindings). *(No persistent reward unlock economy for now—stars, discs, and stamps are celebratory end-of-game feedback only.)*
  - Shared platformer saves: `kratts_platformer_save_lucas` and `kratts_platformer_save_daughter`.

---

## 3. Input Layer (`js/input.js` — Controller + Trackpad Everywhere)
- **Normalized Frame State:** Poll once per `requestAnimationFrame` tick across Gamepad, Keyboard, and Mouse/Trackpad (`moveX`, `moveY`, `jump`, `jumpJustPressed`, `action`, `pauseJustPressed`, `confirmJustPressed`, `activePadIndex`).
- **Dual Master Controllers:** Both connected pads can navigate `#hub` and menus freely (no locked P1-only wall).
- **Multiplayer Select:** Clicking or pressing `A` on the **Multiplayer** button opens a character-select screen where each pad chooses its hero (`player_lucas.png` / `player_daughter.png`) and locks in for the session.
- **Gamepad API & Hot-Plug:**
  - Listen for `gamepadconnected` and `gamepaddisconnected`; poll `navigator.getGamepads()` with standard Xbox/XInput fallback.
  - Apply `0.18` stick deadzone (configurable `0.15–0.20`); prefer D-pad (`buttons[12..15]`) for 2D platformers.
- **Default Mapping (Remappable in Parent Settings):**
  - Move: D-pad or Left Stick (`WASD` / Arrows)
  - Jump / Confirm: `A` (`buttons[0]`), plus `B` (`buttons[1]`) in platforming (`Space` / `W` / `Up`)
  - Action / Power / Shoot: `X` (`buttons[2]`) or `RT` (`buttons[7]`) (`Shift` / `X`)
  - Pause / Hub: `Start` / `Menu` (`buttons[9]`) only
  - Bumpers (`LB`/`RB`): Ignored by default to prevent accidental presses
  - Per-profile remap saved to `arcade_controls_<profile>`
- **2-Player Keyboard Fallback (`Canopy Dash`):**
  - If only one (or zero) gamepads are connected, **P1** uses `WASD` + `Space`/`Shift` (or Pad 0) and **P2** uses `Arrow Keys` + `Enter`/`/` (or Pad 1), with automatic handoff when a second controller connects.
- **Full Trackpad/Mouse + Controller Parity:** Every mini-game (including Sticker Lab) supports both direct trackpad/mouse interaction and full controller navigation with a thick glowing focus ring or floating reticle.

---

## 4. World 1: Dora World (Age 2.5)
- **UX Rules:** `>= 120px` tap targets, `window.speechSynthesis` fallback prompts + big Speaker replay button, zero fail states, gentle wobble on wrong taps.
- **Tap OR Drag + Auto-Assist:** Both tap-to-select/tap-to-place and drag-and-drop supported (`60px` snap radius). After **2 consecutive wrong taps**, gently highlight/pulse the correct answer with a spoken hint so the player never gets stuck.
- **Mini-Games:**
  1. **Backpack Match & Count (Learning):** Match count/color items (1–5) into Backpack with spoken counting; celebrates with Gold Star.
  2. **Shape Bridge (Learning):** Snap/tap circle, square, triangle, and star slabs into broken river bridge slots; avatar crosses to Pyramid.
  3. **Swiper, No Swiping! (Non-Learning):** 3 taps per pop-up across 4–5 hiding spots; 5 clearances per round.
  4. **Bubble & Star Pop (Non-Learning):** Endless pentatonic chime pops on drifting bubbles/stars plus occasional Rainbow Star confetti bursts (every 10 pops).

---

## 5. World 2: Wild Kratts World (Age 5 — Lucas; Shared Platformer with Age 8)
- **Mini-Game Pacing:** All 5 non-platformer mini-games run in **bite-sized rounds (~45–60s)** with a quick win celebration and **Play Again / Back to Map**.
- **Canopy Dash / Mario-Style Platformer (Shared):**
  - **Parity:** Identical gameplay, physics, and Rescue Bubble defaults across both save keys (optional 3-Lives toggle in Parent Settings).
  - **2-Player Split-Screen:** Always horizontal **Top/Bottom split-screen** rendering two stacked `960×270` internal camera viewports (`40×40px` tiles, ~6.75 tiles tall and 24 tiles wide) with independent cameras for laptop screens. Shared Aviva Beacon checkpoints and boss clears count for both players.
  - **Teleport Rescue Bubble:** Falling into a pit or losing a hit while the partner is alive pops the player into a floating **Rescue Bubble** that drifts toward the active partner so either player can pop it and rejoin with brief invincibility.
  - **ASCII-Grid Levels (~90–120 tiles wide, ~45–90s per level):** `G` ground, `#` breakable crate, `?` supply crate, `P` warp pipe/tree, `E` enemy, `.` sky across `level-1.json` (Savanna 1-1), `level-2.json` (Canopy Caverns 1-2), and `level-3.json` (Zach Sky Fortress), with a world-map node selector on `#kratts-map`.
  - **Game Feel & Power-Ups:** Variable jump height, ~100ms coyote time, ~100ms jump buffering, stomp detection, midpoint Aviva Beacon checkpoint. Stacking: Small -> Creature Power Vest (1 extra hit) -> Archerfish Disc (water jets), stepping down on hit.
  - **Zach Sky Fortress Boss (`level-3.json`):**
    - **Easy Mode (Default):** Single-phase arena—Zach patrols with one predictable attack pattern (rolling beetles); hit the **OFF Switch** 3 times to shut him down.
    - **Hard Mode:** Full 3-phase battle:
      1. *Phase 1 (Arena Patrol):* Rolling beetle/laser pattern + hit the OFF Switch once.
      2. *Phase 2 (Dodge & Dash):* Climb fortress platforms to hit 3 shield switches while dodging sweeps.
      3. *Phase 3 (Timed Wave):* Clear spawned Zachbots and hit the final switch (either player in co-op) to trigger a creature-power surge blast.
- **Canopy Dash Sprite & Animation Spec (`assets/private/kratts/platformer/`):**
  - All hero and enemy sprites face right by default; the engine handles horizontal flipping automatically via `ctx.scale(-1, 1)`.
  - **Shared Heroes:** `player_lucas`, `player_daughter` — `idle` (2–4f), `run` (4–6f), `jump_rise` (1f), `jump_fall` (1f), `land_squash` (2f), `hurt` (2f), `rescue_bubble` (2–4f + pop burst), `disc_attack` (3–4f). Power Vest indicator uses a lightweight orbiting badge/aura or sprite trim + HUD icon.
  - **Shared Interactables & HUD:** `crate_break` (`#`, 4f), `crate_supply` (`?`, 3f + empty), `warp_tree` (`P`, 2f), `aviva_beacon` (off / 3f activate / active pulse), `goal_flag` / `tortuga_pad`, `water_disc` (projectile + 3f splash), `rescue_bubble_pickup` (2f), `hud_heart`, `hud_vest`, `hud_disc`.
  - **Level 1 — Savanna 1-1 (`level-1.json`):** Golden sky, distant mesas/acacias, dust motes. Signature prop: bouncy baobab canopy / hippo trampoline (2f squash/spring). Enemies: `savanna_beetle` (4f patrol, 2f stomp), `meerkat_scout` (3f hop/peek). Props/Hazards: `thorn_bush`, `watering_hole_rim`, `dust_puff` (3f).
  - **Level 2 — Canopy Caverns 1-2 (`level-2.json`):** Emerald/teal canopy, layered roots/vines, fireflies, dripping water ripples. Signature prop: crumbling mossy ledges (intact / shake / drop) or mushroom bounce pads. Enemies: `tree_hopper` (4f hop, 2f stomp), `cave_crawler` (4f patrol). Props/Hazards: `spore_vent` (2f telegraph + 3f puff), `hanging_vine_decor` (4f sway).
  - **Level 3 — Zach Sky Fortress (`level-3.json`):** Slate-violet storm clouds, rotating propellers/riveted steel, hazard-striped deck. Signature prop: animated conveyor deck treads (2–3f) and timed steam/laser vents (telegraph + burst). Enemies & Boss: `zachbot_drone` (3f hover, 2f spark), `rolling_beetle_bot` (4f spin), `zach_varmitech` (4f patrol + telegraph/stun), `off_switch` (up / flash / down), `shield_switch` (active / cracked / off), `surge_blast_fx` (5f).
  - **Asset-Work Reduction Rules:** Reskin shared crate/warp frame counts across biomes; use canvas squash/stretch and hit-flash in code instead of extra static hurt/land frames.
- **Tortuga HQ Mini-Games (Bite-Sized Rounds):**
  1. **Habitat Rescue (Learning):** Match 5 animals/round into Savanna, Rainforest, Ocean, or Arctic.
  2. **Creature Math Feeding (Learning):** 5 visual addition/subtraction problems up to 10 to fill power meter.
  3. **Rhino Charge (Non-Learning):** 60s checkpoint runner with mercy bounce, smashable crates, and power discs.
  4. **Archerfish Bug Rush (Non-Learning):** 45s target shooter with combo multipliers and Golden Scarabs.
  5. **Tortuga Claw Crane (Non-Learning):** 5-grab timing drop claw for discs, plushies, and berries.

---

## 6. World 3: Magic School Bus World (Age 8)
- **Expandable Topic Packs (`js/data/msb-content.json`):** Clean JSON schema holding the 4 built-in globe zones (**Solar System**, **Human Body**, **Ocean Floor**, **Volcano**) so new topics can be added later without changing game code. All 4 zones are open immediately on `#msb-map`; each zone card displays a checkmark/stamp once cleared along with its unlocked **Liz's Lab Challenge** button.
- **Mini-Games:**
  1. **Bus Shrinking Mission (Learning):** 4 fixed 5-stage mini-episode missions (3 shield cells, retry hints, free "Ask Liz" 50/50 hint, celebratory passport stamp). Clearing a zone unlocks randomized **Liz's Lab Challenge** drawing strictly factual questions from `msb-content.json`.
  2. **Sequence & Lab Matcher (Learning):** Toggle between ordered sequence cards (planets/food chains) and 4x3/4x4 science memory grid, pulling from `msb-content.json`.
  3. **Shrink-Ray Dodge (Non-Learning):** Steering dodger through space/body tunnels, Liz tokens, temporary shrink boost (`X`/`RT`/`Shift`), 3 hearts, `localStorage` high score.
  4. **Classroom Sandbox / Sticker Lab (Non-Learning):** Fixed `960×540` internal `<canvas>` resolution (scaled cleanly with CSS), 3 starter backgrounds (`Space`, `Volcano`, `Ocean`), ~12 stampable stickers mapped through `sprites.js`, scale/flip/delete controls, and PNG export. Trackpad click-and-drag + Controller floating reticle (`A` to stamp/grab/drop, remappable scale/flip/delete).
  5. **Volcano Lab Bounce (Non-Learning):** Vertical bounce climber with cooling-ice magma pause.

---

## 7. Core Systems & UX Safeguards
- **Asset Manifest & Sprite Resolution (`js/sprites.js`):** Central `SPRITE_MANIFEST` dictionary maps logical asset IDs (e.g., `hub_dora`, `kratts_lucas`, `dora_backpack`) to relative `assets/private/` paths plus canvas fallback draw recipes (shape, color, label) when a file returns 404.
- **Audio File Naming & Fallback Hierarchy (`js/audio.js`):** Key clips by logical ID in `AUDIO_MANIFEST` (e.g., `dora_count_1`, `kratts_smash`, `msb_correct`) pointing to `assets/private/audio/<world>/<id>.mp3`. All non-platformer mini-games trigger ripped audio on key player actions and events. Use a single **voiceover channel** (new clip interrupts old) and a pooled **SFX channel** (allows overlapping pops/chimes), falling back to `window.speechSynthesis` (warm `en-US` voice, rate `0.88`) or Web Audio synth chimes when missing.
- **Save File Schema & Export Format (`js/store.js`):** Wrap all `localStorage` keys into a single versioned JSON snapshot (`{ version: 1, exportedAt, profiles, platformer, controls, settings }`) and validate the `version` key on import before overwriting.
- **Controller Remap UI Scope (Parent Settings):** Global **Action** remap (**Jump**, **Action/Power**, **Pause**, **Confirm**, plus Stick Deadzone slider `0.15–0.20`) stored per profile in `arcade_controls_<profile>`, with an optional toggle to swap `A`/`B` for platforming only.
- **End-of-Game & High Score Behavior:** End screens display **Current Score / Stars** and **Best Score** (with a `"NEW BEST!"` confetti badge if beaten). **Play Again** restarts the exact same level/round immediately with zero confirmation prompt.
- **Parent Settings Lock Gate:** Require holding the lock/gear button (or holding `Start` + `A` on a controller) for **1.5 seconds**, with a circular progress ring filling up, to prevent accidental taps.
- **Controller Disconnect Handling:** If a connected controller disconnects mid-round, immediately trigger the minimal Pause overlay with a brief `"Controller disconnected — press any button or use keyboard to resume"` notice.
- **Dora Endless Mini-Game Exit Flow:** Keep a large, friendly **Back to Map** home button pinned in the top-left corner at all times (alongside `Start`/`Menu` pause).
- **Accessibility / Motion & Contrast:** Respect `prefers-reduced-motion` (toning down screen shake and confetti bursts) and render every active controller focus ring with a high-contrast `4px` glowing outline across all three show themes.

---

## 8. Repository & Build Execution Order (Option B: Full Scaffolding First)
Wire up the complete navigation shell and playable stubs for every mini-game across all three worlds in one pass, then focus iterative engineering on `Canopy Dash` physics, Top/Bottom split-screen, and the Zach Sky Fortress boss.

```text
kids-arcade/
├── AGENTS.md
├── start-arcade.bat
├── index.html
├── css/styles.css
├── js/
│   ├── store.js
│   ├── audio.js
│   ├── input.js
│   ├── sprites.js
│   ├── data/
│   │   └── msb-content.json
│   └── app.js
├── levels/
│   ├── level-1.json
│   ├── level-2.json
│   └── level-3.json
└── assets/
    ├── placeholders/
    └── private/
        ├── hub/
        ├── audio/
        ├── dora/
        ├── kratts/
        │   ├── platformer/
        │   └── minigames/
        └── msb/
```

---

## 9. Session Handoff Protocol (always do this)
- **`HANDOFF.md` is the living project handoff.** After every work session:
  1. Update `HANDOFF.md` - refresh the "Current Project State" section and add a new dated entry at the top of the "Session Log" (what was done, what's next).
  2. Commit all work with a clear message.
  3. **Always push to the `main` branch** (`git push origin main`). No feature-branch workflow unless the user explicitly asks for one.
- Never commit anything under `assets/private/` (gitignored by design).
