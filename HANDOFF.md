# HANDOFF — Kids Arcade Session Log

> **Rule:** After every work session, update this file (latest session at the top) and `git push origin main`.

## Current Project State
- **Status:** Full scaffold complete and playable (placeholder art everywhere — no custom sprites yet).
- **Repo:** https://github.com/hembree8991-design/kids-arcade (private), branch `main`.
- **Run it:** double-click `start-arcade.bat` → http://localhost:8000

### What Exists
- Navigation shell: hub → 3 world maps → game overlays, pause menu, parent settings (hold-lock gate, export/import), multiplayer hero select.
- Core systems: `input.js` (gamepad/kb/mouse, remappable), `sprites.js` (per-asset private→placeholder fallback), `audio.js` (synth + speechSynthesis fallbacks, ripped-clip loader ready), `store.js` (versioned localStorage + JSON snapshots).
- 14 mini-game stubs: Dora (4), Kratts (5 + Canopy Dash platformer w/ top-bottom split-screen + 3 ASCII levels), MSB (4 zone missions, gated Liz's Lab Challenges, dodge, sticker lab, bounce).
- Levels: `levels/level-{1,2,3}.json` (100×10 ASCII grids, regenerated via `tools/gen-levels.js`).

### Known Gaps / Next Up
1. Canopy Dash physics polish: coyote time, jump buffering, variable jump height, stomp feel, midpoint beacon checkpoints.
2. Zach Sky Fortress boss (Easy 3-hit OFF Switch / Hard 3-phase).
3. Controller focus-ring navigation for menus + all mini-games (currently mouse-first).
4. Dora auto-assist (highlight after 2 wrong taps), tap+drag parity, ≥120px targets audit.
5. Per-asset sprite loading is stubbed — drop real PNGs into `assets/private/...` matching `SPRITE_MANIFEST` ids.
6. Split-screen cameras share one level load; two-player handoff/Rescue Bubble needs real partner drift logic.

---

## Session Log

### 2026-12-20 — Session 1 (initial setup + full scaffold)
- Created repo from scratch, git init on `main`, initial commit with folder skeleton + `.gitignore` (private assets ignored, `.gitkeep` dirs preserved) + `start-arcade.bat`.
- Saved master design doc as `AGENTS.md`.
- Built full Option B scaffold: HTML shell, 3-theme CSS, core JS modules, 14 game stubs, 3 generated ASCII levels, MSB content JSON.
- All JS syntax-checked; all assets verified serving 200 via local server.
- Created **private** GitHub repo `hembree8991-design/kids-arcade` and pushed `main` (2 commits).
