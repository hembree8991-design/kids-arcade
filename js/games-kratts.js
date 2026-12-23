/* ===== games-kratts.js — Tortuga HQ bite-sized rounds + Canopy Dash platformer stub ===== */
(function () {
  function canvasPos(canvas, mouse) {
    const r = canvas.getBoundingClientRect();
    return { x: (mouse.x - r.left) * (canvas.width / r.width), y: (mouse.y - r.top) * (canvas.height / r.height) };
  }

  /* ---------- 1. Habitat Rescue (Learning) ---------- */
  registerGame({
    id: 'kratts_habitat', title: 'Habitat Rescue', world: 'kratts', icon: '🦁', tag: 'Learning',
    create(canvas, api) {
      const animals = ['🦁', '🐧', '🐬', '🦜', '🐻‍❄️'];
      const homes = [{ n: 'Savanna', ok: ['🦁', '🐻‍❄️'], c: '#e9c46a' }, { n: 'Arctic', ok: ['🐧', '🐻‍❄️'], c: '#caf0f8' }, { n: 'Ocean', ok: ['🐬'], c: '#48cae4' }, { n: 'Rainforest', ok: ['🦜'], c: '#90be6d' }];
      let dragged = null, placed = 0, score = 0, done = false;
      const slots = animals.map((a, i) => ({ a, x: 120 + i * 170, y: 120, home: null }));

      return {
        get score() { return score; }, get stars() { return 3; }, get done() { return done; },
        update(dt, frame) {
          const p = canvasPos(canvas, frame.mouse);
          if (frame.mouse.justPressed) {
            dragged = slots.find(s => !s.home && Math.hypot(s.x - p.x, s.y - p.y) < 50) || null;
          }
          if (dragged) { dragged.x = p.x; dragged.y = p.y; }
          if (dragged && frame.mouse.justReleased) {
            const home = homes.find((h, i) => p.x > 40 + i * 230 && p.x < 250 + i * 230 && p.y > 380);
            if (home && home.ok.includes(dragged.a)) { dragged.home = true; placed++; score += 20; ArcadeAudio.synth('correct'); api.hud(`Rescued: ${placed}/5`); }
            else { dragged.x = slots.find(s => s === dragged) ? animals.indexOf(dragged.a) : 0; ArcadeAudio.synth('wrong'); dragged.x = 120 + animals.indexOf(dragged.a) * 170; dragged.y = 120; }
            dragged = null;
            if (placed >= 5) { done = true; api.end(score, 3); }
          }
        },
        render(ctx) {
          ctx.fillStyle = '#1b4332'; ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.fillStyle = '#fff'; ctx.font = 'bold 32px sans-serif'; ctx.textAlign = 'center';
          ctx.fillText('Drag each animal to its home!', 480, 55);
          homes.forEach((h, i) => {
            ctx.fillStyle = h.c; ctx.fillRect(40 + i * 230, 380, 210, 120);
            ctx.fillStyle = '#000'; ctx.font = 'bold 22px sans-serif'; ctx.fillText(h.n, 145 + i * 230, 450);
          });
          slots.forEach(s => { if (!s.home) { ctx.font = '54px sans-serif'; ctx.fillText(s.a, s.x, s.y + 18); } });
        },
        destroy() {},
      };
    },
  });

  /* ---------- 2. Creature Math Feeding (Learning) ---------- */
  registerGame({
    id: 'kratts_math', title: 'Creature Math Feeding', world: 'kratts', icon: '➗', tag: 'Learning',
    create(canvas, api) {
      let q = 0, score = 0, done = false;
      const problems = [];
      for (let i = 0; i < 5; i++) {
        const a = 1 + Math.floor(Math.random() * 9), b = 1 + Math.floor(Math.random() * (10 - a));
        const add = Math.random() < 0.5;
        problems.push({ text: add ? `${a} + ${b} = ?` : `${a + b} − ${a} = ?`, answer: add ? a + b : b, choices: shuffle([add ? a + b : b, 1 + Math.floor(Math.random() * 10), 1 + Math.floor(Math.random() * 10)]) });
      }
      return {
        get score() { return score; }, get stars() { return 3; }, get done() { return done; },
        update(dt, frame) {
          if (!frame.mouse.justPressed) return;
          const p = canvasPos(canvas, frame.mouse);
          const prob = problems[q];
          const idx = prob.choices.findIndex((c, i) => p.x > 220 + i * 180 && p.x < 380 + i * 180 && p.y > 380 && p.y < 460);
          if (idx < 0) return;
          if (prob.choices[idx] === prob.answer) { q++; score += 20; ArcadeAudio.synth('correct'); api.hud(`Fed: ${q}/5`); if (q >= 5) { done = true; api.end(score, 3); } }
          else ArcadeAudio.synth('wrong');
        },
        render(ctx) {
          ctx.fillStyle = '#2d6a4f'; ctx.fillRect(0, 0, canvas.width, canvas.height);
          const prob = problems[Math.min(q, 4)];
          ctx.fillStyle = '#fff'; ctx.font = 'bold 64px sans-serif'; ctx.textAlign = 'center';
          ctx.fillText(prob.text, 480, 200);
          ctx.font = '80px sans-serif'; ctx.fillText('🦖', 480, 320);
          prob.choices.forEach((c, i) => {
            ctx.fillStyle = '#ffd60a'; ctx.fillRect(220 + i * 180, 380, 160, 80);
            ctx.fillStyle = '#000'; ctx.font = 'bold 40px sans-serif'; ctx.fillText(String(c), 300 + i * 180, 435);
          });
        },
        destroy() {},
      };
      function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return [...new Set(a)].length >= 3 ? a : [a[0], a[1], a[2], 7]; }
    },
  });

  /* ---------- 3. Rhino Charge (Non-Learning, 60s runner) ---------- */
  registerGame({
    id: 'kratts_rhino', title: 'Rhino Charge', world: 'kratts', icon: '🦏', tag: 'Fun',
    canvasW: 960, canvasH: 400,
    create(canvas, api) {
      let rhino = { y: 300, vy: 0 }, obstacles = [], crates = [], t = 0, timeLeft = 60, score = 0, done = false, spawnIn = 0;
      const keys = Input.state.keysDown;

      return {
        get score() { return score; }, get stars() { return score > 400 ? 3 : score > 200 ? 2 : 1; }, get done() { return done; },
        update(dt, frame) {
          t += dt; timeLeft -= dt / 1000;
          if (timeLeft <= 0) { done = true; api.end(score, score > 200 ? 3 : 2); return; }
          api.hud(`⏱ ${Math.ceil(timeLeft)}s  ★${score}`);
          // jump: A / space / tap
          if ((frame.jumpJustPressed || frame.mouse.justPressed) && rhino.y >= 300) { rhino.vy = -13; ArcadeAudio.synth('jump'); }
          rhino.vy += 0.7; rhino.y = Math.min(300, rhino.y + rhino.vy);
          // spawn
          spawnIn -= dt;
          if (spawnIn <= 0) { spawnIn = 700 + Math.random() * 900; obstacles.push({ x: 980, y: 300 + (Math.random() < 0.5 ? 0 : -60), kind: Math.random() < 0.6 ? 'crate' : 'rock' }); }
          obstacles.forEach(o => o.x -= 6);
          // collisions (smash crates w/ action or stomp from above; mercy bounce)
          obstacles = obstacles.filter(o => {
            if (Math.abs(o.x - 140) < 40 && Math.abs(o.y - rhino.y) < 55) {
              if (o.kind === 'crate' && (frame.action || rhino.vy > 0)) { score += 15; ArcadeAudio.synth('smash'); return false; }
              if (rhino.vy > 0 && rhino.y < o.y - 20) { score += 15; rhino.vy = -10; ArcadeAudio.synth('pop'); return false; } // mercy bounce
              score = Math.max(0, score - 5); rhino.vy = -8; rhino.y -= 10; ArcadeAudio.synth('wrong'); return false;
            }
            return o.x > -60;
          });
          if (t % 300 < dt) score += 5; // distance points
        },
        render(ctx) {
          ctx.fillStyle = '#e9c46a'; ctx.fillRect(0, 0, canvas.width, 360);
          ctx.fillStyle = '#b58a4f'; ctx.fillRect(0, 360, canvas.width, 40);
          Sprites.draw(ctx, 'enemy_beetle', 100, rhino.y - 40, 90, 80);
          obstacles.forEach(o => {
            ctx.font = '48px sans-serif'; ctx.textAlign = 'center';
            ctx.fillText(o.kind === 'crate' ? '📦' : '🪨', o.x, o.y + 16);
          });
          ctx.fillStyle = '#000'; ctx.font = 'bold 26px sans-serif'; ctx.textAlign = 'left';
          ctx.fillText('Jump: A/Space   Smash: X', 20, 40);
        },
        destroy() {},
      };
    },
  });

  /* ---------- 4. Archerfish Bug Rush (Non-Learning, 45s shooter) ---------- */
  registerGame({
    id: 'kratts_archer', title: 'Archerfish Bug Rush', world: 'kratts', icon: '🐟', tag: 'Fun',
    canvasW: 960, canvasH: 480,
    create(canvas, api) {
      let bugs = [], score = 0, combo = 0, timeLeft = 45, done = false, spawnIn = 0;
      return {
        get score() { return score; }, get stars() { return score > 300 ? 3 : score > 150 ? 2 : 1; }, get done() { return done; },
        update(dt, frame) {
          timeLeft -= dt / 1000;
          if (timeLeft <= 0) { done = true; api.end(score, score > 150 ? 3 : 2); return; }
          api.hud(`⏱ ${Math.ceil(timeLeft)}s  ★${score}  x${combo}`);
          spawnIn -= dt;
          if (spawnIn <= 0) { spawnIn = 500 + Math.random() * 500; bugs.push({ x: 60 + Math.random() * 840, y: -30, v: 1 + Math.random() * 1.5, golden: Math.random() < 0.1 }); }
          bugs.forEach(b => b.y += b.v);
          bugs = bugs.filter(b => b.y < 510);
          if (frame.actionJustPressed || frame.mouse.justPressed) {
            const p = canvasPos(canvas, frame.mouse);
            const b = bugs.find(b => Math.hypot(b.x - p.x, b.y - p.y) < 40);
            if (b) { combo++; score += (b.golden ? 50 : 10) * Math.min(5, combo); ArcadeAudio.synth(b.golden ? 'win' : 'pop'); bugs = bugs.filter(x => x !== b); }
            else { combo = 0; ArcadeAudio.synth('wrong'); }
          }
        },
        render(ctx) {
          const g = ctx.createLinearGradient(0, 0, 0, canvas.height);
          g.addColorStop(0, '#90e0ef'); g.addColorStop(1, '#0077b6');
          ctx.fillStyle = g; ctx.fillRect(0, 0, canvas.width, canvas.height);
          bugs.forEach(b => { ctx.font = `${b.golden ? 52 : 40}px sans-serif`; ctx.textAlign = 'center'; ctx.fillText(b.golden ? '🪲✨' : '🪲', b.x, b.y); });
          Sprites.draw(ctx, 'player_lucas', 430, 400, 100, 70);
        },
        destroy() {},
      };
    },
  });

  /* ---------- 5. Tortuga Claw Crane (Non-Learning, 5 grabs) ---------- */
  registerGame({
    id: 'kratts_claw', title: 'Tortuga Claw Crane', world: 'kratts', icon: '🕹️', tag: 'Fun',
    canvasW: 720, canvasH: 540,
    create(canvas, api) {
      const prizes = [{ e: '💿', x: 0 }, { e: '🧸', x: 0 }, { e: '🫐', x: 0 }, { e: '💿', x: 0 }, { e: '🧸', x: 0 }].map(p => ({ ...p, x: 120 + Math.random() * 480, got: false }));
      let claw = { x: 360, phase: 'move', dropY: 60, grabbing: null }, grabs = 0, score = 0, done = false;

      return {
        get score() { return score; }, get stars() { return score >= 4 ? 3 : score >= 2 ? 2 : 1; }, get done() { return done; },
        update(dt, frame) {
          api.hud(`Grabs: ${grabs}/5  ★${score}`);
          if (claw.phase === 'move') {
            claw.x += frame.moveX * 6 || (frame.mouse.justPressed ? 0 : 0);
            if (frame.mouse.x) { const p = canvasPos(canvas, frame.mouse); claw.x += (p.x - claw.x) * 0.06; }
            if (frame.confirmJustPressed || frame.mouse.justPressed) claw.phase = 'drop';
          } else if (claw.phase === 'drop') {
            claw.dropY += 8;
            const hit = prizes.find(p => !p.got && Math.abs(p.x - claw.x) < 34 && Math.abs(440 - claw.dropY) < 34);
            const miss = claw.dropY > 460;
            if (hit || miss) {
              if (hit) { hit.got = true; score++; ArcadeAudio.synth('correct'); } else ArcadeAudio.synth('wrong');
              claw.phase = 'lift';
            }
          } else { // lift
            claw.dropY -= 10;
            if (claw.dropY <= 60) { grabs++; claw.dropY = 60; claw.phase = 'move'; if (grabs >= 5) { done = true; api.end(score, score >= 2 ? 3 : 1); } }
          }
        },
        render(ctx) {
          ctx.fillStyle = '#212121'; ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.strokeStyle = '#666'; ctx.strokeRect(60, 40, 600, 460);
          // claw
          ctx.fillStyle = '#ccc'; ctx.fillRect(claw.x - 4, 40, 8, claw.dropY - 40);
          ctx.fillStyle = '#f00'; ctx.beginPath(); ctx.moveTo(claw.x - 24, claw.dropY); ctx.lineTo(claw.x, claw.dropY + 26); ctx.lineTo(claw.x + 24, claw.dropY); ctx.closePath(); ctx.fill();
          prizes.forEach(p => { if (!p.got) { ctx.font = '44px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(p.e, p.x, 455); } });
          ctx.fillStyle = '#fff'; ctx.font = 'bold 22px sans-serif'; ctx.textAlign = 'center';
          ctx.fillText('Move: mouse/stick — Drop: A / click', 360, 528);
        },
        destroy() {},
      };
    },
  });

  /* ---------- 6. Canopy Dash (Mario-style platformer stub) ---------- */
  registerGame({
    id: 'canopy_dash', title: 'Canopy Dash', world: 'kratts', icon: '🌴', tag: 'Platformer',
    canvasW: 960, canvasH: 552,
    create(canvas, api) {
      const TILE = 40, VIEW_H = 270, VIEW_W = 24;
      // Enemy roster mapping (level chars → Wild Kratts Zachbot archetypes).
      // dw/dh = sprite draw size (bottom-anchored at hitbox bottom); rate = walk-cycle ms/frame.
      // still = holds position (plants/turrets); fly = hovers in place, ignores ledges.
      const ENEMY_KINDS = {
        E: { type: 'zachbot_walker',       w: 42, h: 40, dw: 40, dh: 48, rate: 130 },
        e: { type: 'spiked_porcupine_bot', w: 44, h: 40, dw: 48, dh: 40, rate: 130 },
        V: { type: 'snap_trap_vine',       w: 36, h: 40, dw: 40, dh: 58, rate: 420, still: true },
        D: { type: 'zach_rotor_drone',     w: 46, h: 40, dw: 50, dh: 42, rate: 110, fly: true },
        T: { type: 'zachbot_turret',       w: 44, h: 40, dw: 50, dh: 36, rate: 520, still: true },
        N: { type: 'net_gunner_zachbot',   w: 40, h: 40, dw: 36, dh: 52, rate: 160 },
      };
      const twoPlayer = !!(api.opts.twoPlayer);
      let rows = [], W = 0, H = 0, levelName = '', done = false, score = 0, cleared = false;

      const settings = api.settings || Store.getSettings();
      const players = [makePlayer(api.opts.level ? 'lucas' : (api.mp.p1 || 'lucas'), 0)];
      if (twoPlayer) players.push(makePlayer(api.mp.p2 || 'daughter', 1));

      function makePlayer(hero, slot) {
        return { hero, slot, x: 80, y: 200, vx: 0, vy: 0, w: 30, h: 36, onGround: false, facing: 1, hearts: settings.threeLives ? 3 : 2, inv: 0, inBubble: false, camX: 0, camY: 0, coyote: 0, jumpBuf: 0, animT: 0, idleT: 0 };
      }

      const levelPath = `levels/${api.opts.level || 'level-1'}.json`;
      const enemies = [];
      let loaded = false;

      fetch(levelPath).then(r => r.json()).then(lvl => {
        rows = lvl.rows; W = lvl.width; H = lvl.height; levelName = lvl.name;
        rows.forEach((row, ry) => [...row].forEach((ch, rx) => {
          const kind = ENEMY_KINDS[ch];
          if (kind) enemies.push({ x: rx * TILE, y: ry * TILE, oy: ry * TILE, w: kind.w, h: kind.h, vx: kind.still ? 0 : -1, dead: false, squashed: false, squashT: 0, animT: 0, ox: rx * TILE, type: kind.type, dw: kind.dw, dh: kind.dh, rate: kind.rate, fly: !!kind.fly, still: !!kind.still });
          if (ch === 'F') api.hud(''); // goal exists
        }));
        players.forEach(p => { p.x = (lvl.spawn.x) * TILE; p.y = (lvl.spawn.y - 1) * TILE; });
        loaded = true;
      });

      function solidAt(px, py) {
        const rx = Math.floor(px / TILE), ry = Math.floor(py / TILE);
        if (rx < 0 || rx >= W || ry < 0 || ry >= H) return ry >= H; // sides open? treat floor as solid below
        const ch = rows[ry][rx];
        return ch === 'G' || ch === '#' || ch === '?';
      }

      function movePlayer(p, dt, frame) {
        // P1: pad0 / WASD; P2: arrows+Enter via raw keys
        const k = Input.state.keysDown;
        let mx = 0, jump = false;
        if (p.slot === 0) {
          mx = frame.moveX || ((k.has('KeyA') ? -1 : 0) + (k.has('KeyD') ? 1 : 0));
          jump = frame.jumpJustPressed || k.has('Space');
        } else {
          mx = (k.has('ArrowLeft') ? -1 : 0) + (k.has('ArrowRight') ? 1 : 0);
          jump = k.has('Enter') || k.has('Slash');
        }
        p.vx = mx * 4;
        if (mx !== 0) p.facing = mx > 0 ? 1 : -1;
        // Jump feel: ~100ms coyote time + ~100ms jump buffering + variable jump height
        if (p.onGround) p.coyote = 100; else p.coyote -= dt;
        if (jump) p.jumpBuf = 120; else p.jumpBuf -= dt;
        if (p.jumpBuf > 0 && p.coyote > 0) {
          p.vy = -12.5; p.jumpBuf = 0; p.coyote = 0; ArcadeAudio.synth('jump');
        }
        if (!jump && p.vy < -4) p.vy = -4; // release early = shorter hop
        p.vy = Math.min(16, p.vy + 0.55);
        if (p.onGround && Math.abs(p.vx) > 0.1) { p.animT += dt; p.idleT = 0; }
        else if (p.onGround) { p.idleT += dt; p.animT = 0; }

        // horizontal
        p.x += p.vx;
        if (solidAt(p.x + (p.vx > 0 ? p.w : 0), p.y + 4) || solidAt(p.x + (p.vx > 0 ? p.w : 0), p.y + p.h - 4)) {
          p.x = p.vx > 0 ? Math.floor((p.x + p.w) / TILE) * TILE - p.w - 1 : (Math.floor(p.x / TILE) + 1) * TILE + 1;
          p.vx = 0;
        }
        // vertical
        p.y += p.vy;
        p.onGround = false;
        if (p.vy > 0 && (solidAt(p.x + 4, p.y + p.h) || solidAt(p.x + p.w - 4, p.y + p.h))) {
          p.y = Math.floor((p.y + p.h) / TILE) * TILE - p.h; p.vy = 0; p.onGround = true;
        }
        if (p.inv > 0) p.inv -= dt;

        // pit -> rescue bubble (or lose heart in 3-lives mode)
        if (p.y > H * TILE + 100) {
          if (settings.threeLives) { p.hearts--; if (p.hearts <= 0) { p.x = 80; p.y = 200; p.hearts = 2; } else respawn(p); }
          else { p.inBubble = true; p.x = Math.max(80, p.x - 200); p.y = 120; } // drift toward partner (stub)
        }
        if (p.inBubble && Math.hypot(p.x - (players[1 - p.slot] || p).x, p.y - players[0].y) < 50) { p.inBubble = false; p.inv = 1500; ArcadeAudio.synth('pop'); }

        // enemies: stomp or hurt
        enemies.forEach(e => {
          if (e.dead || p.inv > 0) return;
          if (Math.abs(e.x + e.w / 2 - (p.x + p.w / 2)) < 34 && Math.abs(e.y + e.h / 2 - (p.y + p.h / 2)) < 34) {
            if (p.vy > 0 && p.y + p.h < e.y + e.h / 2) { e.squashed = true; e.squashT = 900; p.vy = -9; score += 25; ArcadeAudio.synth('smash'); }
            else { p.hearts--; p.inv = 1500; p.vy = -8; ArcadeAudio.synth('wrong'); if (p.hearts <= 0) respawn(p); }
          }
        });

        // goal flag
        const goal = findGoal();
        if (goal && Math.abs(goal.x - p.x) < TILE && !cleared) {
          cleared = true; score += 100; ArcadeAudio.synth('win');
          setTimeout(() => { done = true; api.end(score, 3); }, 800);
        }
        // camera
        p.camX = Math.max(0, Math.min(W * TILE - VIEW_W * TILE, p.x - VIEW_W * TILE / 2));
        p.camY = Math.max(0, Math.min(H * TILE - VIEW_H, p.y - VIEW_H / 2));
      }

      function respawn(p) { p.x = 80; p.y = 200; p.vy = 0; p.hearts = settings.threeLives ? p.hearts : 2; p.inv = 1500; }
      function findGoal() {
        for (let ry = 0; ry < H; ry++) for (let rx = 0; rx < W; rx++) if (rows[ry] && rows[ry][rx] === 'F') return { x: rx * TILE, y: ry * TILE };
        return null;
      }

      function renderViewport(ctx, p, oy, label) {
        ctx.save();
        ctx.beginPath(); ctx.rect(0, oy, canvas.width, VIEW_H); ctx.clip();
        // Sky base
        const skies = { savanna: '#ffe3a3', caverns: '#2d6a4f', fortress: '#5e548e' };
        ctx.fillStyle = skies[themeKey()] || '#8ecae6';
        ctx.fillRect(0, oy, canvas.width, VIEW_H);
        // Modular savanna backdrop: 4 panels drawn in shuffled deterministic
        // order (A → C → B → D) with no mirror seams — each panel has neutral
        // flat-grass/sky edge buffers, horizon locked at ~45% so segments join.
        // Zoomed 1.6x, bottom-anchored (crops sky), parallax < 1.0.
        if (themeKey() === 'savanna') {
          const panels = ['savanna_panel_a', 'savanna_panel_c', 'savanna_panel_b', 'savanna_panel_d']
            .map(Sprites.background).filter(Boolean);
          if (panels.length) {
            const zoom = 1.6;
            const bh = VIEW_H * zoom, by = oy + VIEW_H - bh;
            const bw0 = bh * (panels[0].width / panels[0].height);
            const scroll = p.camX * 0.35;
            const k0 = Math.floor(scroll / bw0), off = scroll - k0 * bw0;
            for (let bx = -off, k = k0; bx < canvas.width; bx += bw0, k++) {
              const panel = panels[((k % panels.length) + panels.length) % panels.length];
              ctx.drawImage(panel, bx, by, bh * (panel.width / panel.height), bh);
            }
          }
        }
        ctx.translate(-p.camX, oy - p.camY);
        // tiles in view
        const x0 = Math.max(0, Math.floor(p.camX / TILE)), x1 = Math.min(W, x0 + VIEW_W + 1);
        for (let ry = 0; ry < H; ry++) for (let rx = x0; rx < x1; rx++) {
          const ch = rows[ry][rx];
          if (ch === 'G') {
            const gx = rx * TILE, gy = ry * TILE;
            // solid dirt body — ground reads as one mass (the grass chunk art
            // tapers and can't tile, which left dark gaps between rows)
            ctx.fillStyle = '#9c6b38'; ctx.fillRect(gx, gy, TILE, TILE);
            ctx.fillStyle = 'rgba(0,0,0,0.16)'; ctx.fillRect(gx, gy + TILE - 5, TILE, 5);
            if (rx === 0 || rows[ry][rx - 1] !== 'G') { ctx.fillStyle = 'rgba(0,0,0,0.14)'; ctx.fillRect(gx, gy, 3, TILE); }
            if (rx === W - 1 || rows[ry][rx + 1] !== 'G') { ctx.fillStyle = 'rgba(0,0,0,0.14)'; ctx.fillRect(gx + TILE - 3, gy, 3, TILE); }
            // grass cap on exposed tops; it pokes ~8px above the surface line so
            // feet sink slightly into the grass instead of hovering
            if (ry === 0 || rows[ry - 1][rx] !== 'G') {
              if (Sprites.has('grass_tile')) Sprites.drawFrame(ctx, 'grass_tile', 'cap', gx, gy - 8, TILE + 1, 16);
              else { ctx.fillStyle = '#7cb342'; ctx.fillRect(gx, gy - 8, TILE + 1, 10); }
            }
            // decorative thorn bush on some open ground tops (bottom edge sits on the tile)
            if (ry > 0 && rows[ry - 1][rx] === '.' && (rx * 7 + ry * 13) % 17 === 0 && Sprites.has('thorn_bush')) {
              Sprites.drawFrame(ctx, 'thorn_bush', 'variants', rx * TILE - 6, ry * TILE - 28, TILE + 12, 30, { frameIndex: rx % 4 });
            }
          }
          else if (ch === 'E') { /* enemies drawn below */ }
          else if (ch === 'F') Sprites.draw(ctx, 'goal_flag', rx * TILE, ry * TILE - 10, TILE, TILE + 10);
          else if (ch === 'B') Sprites.draw(ctx, 'aviva_beacon', rx * TILE, ry * TILE, TILE, TILE);
          else if (ch === '?') Sprites.drawFrame(ctx, 'crate_break', 'shake', rx * TILE, ry * TILE, TILE, TILE);
          else if (ch === '#') Sprites.drawFrame(ctx, 'crate_break', 'intact', rx * TILE, ry * TILE, TILE, TILE);
        }
        // enemies (animated walk cycle / downed stomp frame — bottom-anchored,
        // drawn at per-type sprite size so tall bots/plants rise above the tile)
        enemies.forEach(e => {
          if (e.dead) return;
          if (e.squashed) {
            const sw = e.dw + 10, sh = Math.round(e.dh * 0.55);
            Sprites.drawFrame(ctx, e.type, 'stomp', e.x + (e.w - sw) / 2, e.y + e.h - sh, sw, sh);
            return;
          }
          Sprites.drawFrame(ctx, e.type, 'walk', e.x + (e.w - e.dw) / 2, e.y + e.h - e.dh, e.dw, e.dh, { facingRight: e.still ? true : e.vx > 0, frameIndex: Math.floor(e.animT / e.rate) });
        });
        // players
        players.forEach(pl => {
          if (pl.inv > 0 && Math.floor(pl.inv / 100) % 2) return; // blink
          if (pl.inBubble) { ctx.strokeStyle = '#ade8f4'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(pl.x + 15, pl.y + 18, 30, 0, Math.PI * 2); ctx.stroke(); }
          const spriteId = pl.hero === 'lucas' ? 'player_lucas' : 'player_daughter';
          const pw = 42, ph = 48;
          let frame = 'idle', fi = 0;
          if (!pl.onGround) frame = pl.vy < 0 ? 'jump' : 'fall';
          else if (Math.abs(pl.vx) > 0.1) { frame = 'run'; fi = Math.floor(pl.animT / 110); }
          // idle "breathing": gentle bob so standing heroes stay alive
          const idleBob = frame === 'idle' && pl.onGround ? Math.sin(pl.idleT / 320) * 1.6 : 0;
          if (Sprites.has(spriteId)) Sprites.drawFrame(ctx, spriteId, frame, pl.x + pl.w / 2 - pw / 2, pl.y + pl.h - ph + idleBob, pw, ph, { facingRight: pl.facing > 0, frameIndex: fi });
          else Sprites.draw(ctx, spriteId, pl.x, pl.y, pl.w, pl.h, pl.facing > 0);
        });
        ctx.restore();
        // HUD per viewport
        ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(6, oy + 6, 150, 28);
        ctx.fillStyle = '#fff'; ctx.font = 'bold 18px sans-serif'; ctx.textAlign = 'left';
        ctx.fillText(`${label} ${'❤️'.repeat(Math.max(0, p.hearts))}`, 12, oy + 26);
      }
      function themeKey() {
        return levelName.includes('Savanna') ? 'savanna' : levelName.includes('Cavern') ? 'caverns' : 'fortress';
      }

      let bugTimer = 0;
      return {
        get score() { return score; }, get stars() { return cleared ? 3 : 1; }, get done() { return done; },
        update(dt, frame) {
          if (!loaded) return;
          // enemy patrol
          enemies.forEach(e => {
            if (e.dead) return;
            if (e.squashed) { e.squashT -= dt; if (e.squashT <= 0) e.dead = true; return; }
            e.animT += dt;
            if (e.still) return; // vines & turrets hold position (animate only)
            e.x += e.vx;
            if (e.fly) {
              // rotor drone: gentle hover bob, fixed patrol span (ignores ledges/pits)
              e.y = e.oy + Math.sin(e.animT / 260) * 5;
              if (Math.abs(e.x - e.ox) > 90) e.vx *= -1;
            } else if (Math.abs(e.x - e.ox) > 80 || !solidAt(e.x + (e.vx > 0 ? e.w : 0), e.y + e.h + 2)) e.vx *= -1; // flip at leash end or ledge (probe just past the leading foot, below the feet line)
          });
          players.forEach(p => movePlayer(p, dt, frame));
          api.hud(`${levelName}  ★${score}${twoPlayer ? '' : '   A: jump'}`);
        },
        render(ctx) {
          if (!loaded) { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, canvas.width, canvas.height); ctx.fillStyle = '#fff'; ctx.font = '24px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('Loading level…', 480, 270); return; }
          if (twoPlayer) {
            renderViewport(ctx, players[0], 0, 'P1');
            renderViewport(ctx, players[1], VIEW_H + 12, 'P2');
            ctx.fillStyle = '#000'; ctx.fillRect(0, VIEW_H, canvas.width, 12);
          } else {
            renderViewport(ctx, players[0], (canvas.height - VIEW_H) / 2, 'P1');
          }
        },
        destroy() {},
      };
    },
  });
})();
