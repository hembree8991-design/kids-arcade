/* ===== games-msb.js — Magic School Bus World mini-game stubs (age 8) ===== */
(function () {
  function canvasPos(canvas, mouse) {
    const r = canvas.getBoundingClientRect();
    return { x: (mouse.x - r.left) * (canvas.width / r.width), y: (mouse.y - r.top) * (canvas.height / r.height) };
  }

  // msb-content.json is fetched lazily by games that need it
  let content = null;
  function getContent() {
    if (content) return Promise.resolve(content);
    return fetch('js/data/msb-content.json').then(r => r.json()).then(j => (content = j));
  }

  /* ---------- 1. Bus Shrinking Mission (Learning, one tile per zone) ---------- */
  function makeMissionGame(zoneId) {
    return {
      id: `msb_mission_${zoneId}`, title: `Mission: ${zoneId === 'solar' ? 'Solar System' : zoneId === 'body' ? 'Human Body' : zoneId === 'ocean' ? 'Ocean Floor' : 'Volcano'}`,
      world: 'msb', icon: '🚌', tag: 'Learning', zone: zoneId,
      create(canvas, api) {
        let zone = null, stage = 0, score = 0, done = false, hint = false;
        getContent().then(c => { zone = c.zones.find(z => z.id === zoneId) || c.zones[0]; });

        return {
          get score() { return score; }, get stars() { return 3; }, get done() { return done; },
          update(dt, frame) {
            if (!zone || !frame.mouse.justPressed) return;
            const p = canvasPos(canvas, frame.mouse);
            const stages = zone.mission.stages;
            if (stage >= stages.length) return;
            const s = stages[stage];
            const idx = s.choices.findIndex((_, i) => p.x > 140 + i * 240 && p.x < 360 + i * 240 && p.y > 380 && p.y < 460);
            if (idx < 0) return;
            if (idx === s.answer) { stage++; score += 20; ArcadeAudio.synth('correct'); api.hud(`${zone.name}: ${stage}/${stages.length}`);
              if (stage >= stages.length) {
                const prof = Store.getProfile(api.kidId); prof.zoneCleared = prof.zoneCleared || {}; prof.zoneCleared[zoneId] = true; Store.saveProfile(prof);
                done = true; api.end(score, 3);
              }
            } else { ArcadeAudio.synth('wrong'); hint = true; }
          },
          render(ctx) {
            ctx.fillStyle = '#3c096c'; ctx.fillRect(0, 0, canvas.width, canvas.height);
            if (!zone) return;
            const stages = zone.mission.stages;
            ctx.fillStyle = '#fff'; ctx.font = 'bold 30px sans-serif'; ctx.textAlign = 'center';
            ctx.fillText(`${zone.icon} ${zone.mission.title}`, 480, 60);
            if (stage < stages.length) {
              const s = stages[stage];
              ctx.font = 'bold 36px sans-serif'; ctx.fillText(s.prompt, 480, 180);
              ctx.font = '70px sans-serif'; ctx.fillText('🚌', 480, 290);
              s.choices.forEach((c, i) => {
                ctx.fillStyle = hint && i === s.answer ? '#7ae582' : '#ffd60a';
                ctx.fillRect(140 + i * 240, 380, 220, 80);
                ctx.fillStyle = '#000'; ctx.font = 'bold 26px sans-serif'; ctx.fillText(c, 250 + i * 240, 430);
              });
            }
          },
          destroy() {},
        };
      },
    };
  }

  /* ---------- 2. Liz's Lab Challenge (unlocked after zone clear) ---------- */
  function makeLabGame(zoneId) {
    return {
      id: `msb_lab_${zoneId}`, title: `Lab Challenge: ${zoneId[0].toUpperCase()}${zoneId.slice(1)}`,
      world: 'msb', icon: '🦎', tag: 'Learning', zone: zoneId, gated: true,
      create(canvas, api) {
        let zone = null, qs = [], q = 0, score = 0, done = false;
        getContent().then(c => { zone = c.zones.find(z => z.id === zoneId); qs = shuffle(zone.quiz.slice()); });

        return {
          get score() { return score; }, get stars() { return q >= qs.length ? 3 : 1; }, get done() { return done; },
          update(dt, frame) {
            if (!zone || q >= qs.length || !frame.mouse.justPressed) return;
            const p = canvasPos(canvas, frame.mouse);
            const cur = qs[q];
            const idx = cur.choices.findIndex((_, i) => p.x > 140 + i * 240 && p.x < 360 + i * 240 && p.y > 380 && p.y < 460);
            if (idx < 0) return;
            if (idx === cur.answer) { q++; score += 25; ArcadeAudio.synth('correct'); api.hud(`${q}/${qs.length}`); if (q >= qs.length) { done = true; api.end(score, 3); } }
            else ArcadeAudio.synth('wrong');
          },
          render(ctx) {
            ctx.fillStyle = '#240046'; ctx.fillRect(0, 0, canvas.width, canvas.height);
            if (!zone) return;
            ctx.fillStyle = '#fff'; ctx.font = 'bold 30px sans-serif'; ctx.textAlign = 'center';
            ctx.fillText(`🦎 Liz's Lab Challenge — ${zone.name}`, 480, 60);
            const cur = qs[Math.min(q, qs.length - 1)];
            if (!cur) return;
            ctx.font = 'bold 34px sans-serif'; ctx.fillText(cur.q, 480, 180);
            cur.choices.forEach((c, i) => {
              ctx.fillStyle = '#90e0ef'; ctx.fillRect(140 + i * 240, 380, 220, 80);
              ctx.fillStyle = '#000'; ctx.font = 'bold 24px sans-serif'; ctx.fillText(c, 250 + i * 240, 430);
            });
          },
          destroy() {},
        };
      },
    };
    function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  }

  // Register zone missions; lab challenges appear on the map only after that zone is cleared (stamp)
  getContent().then(() => {
    c_zones().forEach(z => {
      registerGame(makeMissionGame(z.id));
      registerGame(makeLabGame(z.id));
    });
    if (window.Arcade && Arcade.refreshMaps) Arcade.refreshMaps();
  });
  function c_zones() { return content.zones; }

  /* ---------- 3. Shrink-Ray Dodge (Non-Learning) ---------- */
  registerGame({
    id: 'msb_dodge', title: 'Shrink-Ray Dodge', world: 'msb', icon: '🛸', tag: 'Fun',
    create(canvas, api) {
      let ship = { x: 480, y: 270 }, rocks = [], tokens = [], score = 0, hearts = 3, t = 0, done = false, spawnIn = 0;
      return {
        get score() { return score; }, get stars() { return score > 400 ? 3 : score > 200 ? 2 : 1; }, get done() { return done; },
        update(dt, frame) {
          t += dt; spawnIn -= dt;
          ship.x += frame.moveX * 6; ship.y += frame.moveY * 6;
          ship.x = Math.max(30, Math.min(930, ship.x)); ship.y = Math.max(30, Math.min(510, ship.y));
          if (spawnIn <= 0) { spawnIn = Math.max(250, 700 - t / 50); rocks.push({ x: -30, y: 40 + Math.random() * 460, v: 3 + Math.random() * 3, r: 16 + Math.random() * 20 }); }
          if (Math.random() < 0.004) tokens.push({ x: -20, y: 60 + Math.random() * 420, v: 3 });
          rocks.forEach(o => o.x += o.v); tokens.forEach(o => o.x += o.v);
          rocks = rocks.filter(o => o.x < 1000); tokens = tokens.filter(o => o.x < 1000);
          const hit = rocks.findIndex(o => Math.hypot(o.x - ship.x, o.y - ship.y) < o.r + 18);
          if (hit >= 0) { rocks.splice(hit, 1); hearts--; ArcadeAudio.synth('wrong'); if (hearts <= 0) { done = true; api.end(score, score > 200 ? 3 : 1); } }
          const tk = tokens.findIndex(o => Math.hypot(o.x - ship.x, o.y - ship.y) < 34);
          if (tk >= 0) { tokens.splice(tk, 1); score += 50; ArcadeAudio.synth('correct'); }
          score += dt * 0.02;
          api.hud(`★${Math.floor(score)}  ❤️${hearts}`);
        },
        render(ctx) {
          ctx.fillStyle = '#03045e'; ctx.fillRect(0, 0, canvas.width, canvas.height);
          for (let i = 0; i < 40; i++) { ctx.fillStyle = '#fff'; ctx.fillRect((i * 137 + t * 0.05) % 960, (i * 89) % 540, 2, 2); }
          rocks.forEach(o => { ctx.fillStyle = '#6c757d'; ctx.beginPath(); ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2); ctx.fill(); });
          tokens.forEach(o => { ctx.font = '36px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('🦎', o.x, o.y); });
          Sprites.draw(ctx, 'msb_bus', ship.x - 28, ship.y - 18, 56, 36);
        },
        destroy() {},
      };
    },
  });

  /* ---------- 4. Sticker Lab (sandbox, PNG export) ---------- */
  registerGame({
    id: 'msb_stickers', title: 'Sticker Lab', world: 'msb', icon: '🏷️', tag: 'Sandbox',
    create(canvas, api) {
      const stickers = ['🚌', '🌋', '🐙', '🪐', '🦎', '⚗️', '🔬', '🧪', '📚', '✏️', '🧫', '💡'];
      const bgs = { Space: '#03045e', Volcano: '#6a040f', Ocean: '#023e8a' };
      let bg = 'Space', placed = [], sel = -1, pickIdx = 0;
      const palette = stickers.map((e, i) => ({ e, x: 40 + i * 62, y: 24 }));

      return {
        get score() { return placed.length * 5; }, get stars() { return placed.length > 8 ? 3 : 1; }, get done() { return false; },
        update(dt, frame) {
          const p = canvasPos(canvas, frame.mouse);
          if (frame.mouse.justPressed) {
            const pk = palette.findIndex(s => Math.abs(s.x - p.x) < 26 && Math.abs(s.y - p.y) < 26);
            if (pk >= 0) { pickIdx = pk; sel = -1; return; }
            for (let i = 0; i < 3; i++) if (Math.abs(880 + i * 34 - p.x) < 16 && Math.abs(24 - p.y) < 16) { bg = ['Space', 'Volcano', 'Ocean'][i]; return; }
            const hit = placed.map((s, i) => ({ i, d: Math.hypot(s.x - p.x, s.y - p.y) })).filter(o => o.d < 30).sort((a, b) => a.d - b.d)[0];
            if (hit) { sel = hit.i; return; }
            placed.push({ e: stickers[pickIdx], x: p.x, y: p.y }); sel = -1; ArcadeAudio.synth('pop');
          }
          if (sel >= 0 && frame.mouse.down) { const s = placed[sel]; s.x = p.x; s.y = p.y; }
          if (sel >= 0 && frame.mouse.justReleased) sel = -1;
          if (frame.actionJustPressed && sel >= 0) { placed.splice(sel, 1); sel = -1; ArcadeAudio.synth('wrong'); }
          if (frame.confirmJustPressed) { // export PNG
            const a = document.createElement('a'); a.download = 'sticker-lab.png'; a.href = canvas.toDataURL('image/png'); a.click();
          }
        },
        render(ctx) {
          ctx.fillStyle = bgs[bg]; ctx.fillRect(0, 0, canvas.width, 500);
          ctx.fillStyle = '#212121'; ctx.fillRect(0, 0, canvas.width, 56);
          palette.forEach((s, i) => {
            ctx.font = '34px sans-serif'; ctx.textAlign = 'center';
            ctx.fillText(s.e, s.x, s.y + 12);
            if (i === pickIdx) { ctx.strokeStyle = '#00e5ff'; ctx.lineWidth = 3; ctx.strokeRect(s.x - 26, s.y - 22, 52, 48); }
          });
          ['Space', 'Volcano', 'Ocean'].forEach((b, i) => {
            ctx.fillStyle = bgs[b]; ctx.fillRect(866 + i * 34, 8, 28, 32);
            if (b === bg) { ctx.strokeStyle = '#fff'; ctx.strokeRect(866 + i * 34, 8, 28, 32); }
          });
          placed.forEach(s => { ctx.font = '44px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(s.e, s.x, s.y); });
          if (sel >= 0) { ctx.strokeStyle = '#00e5ff'; ctx.strokeRect(placed[sel].x - 28, placed[sel].y - 34, 56, 56); }
          ctx.fillStyle = '#fff'; ctx.font = '14px sans-serif'; ctx.textAlign = 'left';
          ctx.fillText('Click to stamp · drag to move · X deletes · Start saves PNG', 340, 528);
        },
        destroy() {},
      };
    },
  });

  /* ---------- 5. Volcano Lab Bounce (Non-Learning climber) ---------- */
  registerGame({
    id: 'msb_bounce', title: 'Volcano Lab Bounce', world: 'msb', icon: '🌋', tag: 'Fun',
    canvasW: 540, canvasH: 640,
    create(canvas, api) {
      let ball = { x: 270, y: 600, vx: 3, vy: -10 }, pads = [], score = 0, camY = 0, done = false, height = 0;
      for (let i = 0; i < 14; i++) pads.push({ x: 40 + Math.random() * 440, y: 640 - i * 90, ice: Math.random() < 0.2 });

      return {
        get score() { return Math.floor(height); }, get stars() { return height > 900 ? 3 : height > 450 ? 2 : 1; }, get done() { return done; },
        update(dt, frame) {
          ball.vy += 0.35; ball.x += ball.vx + frame.moveX * 2; ball.y += ball.vy;
          if (ball.x < 16) { ball.x = 16; ball.vx = Math.abs(ball.vx); }
          if (ball.x > 524) { ball.x = 524; ball.vx = -Math.abs(ball.vx); }
          pads.forEach(pd => {
            if (ball.vy > 0 && Math.abs(ball.x - pd.x) < 45 && ball.y > pd.y - 12 && ball.y < pd.y + 22) {
              ball.vy = pd.ice ? -8 : -12; ArcadeAudio.synth('pop'); score += 10;
              if (pd.ice) setTimeout(() => { ball.vx = -ball.vx; }, 400); // cooling pause flip
            }
          });
          if (ball.y > 640 + camY + 40) { done = true; api.end(Math.floor(height), height > 450 ? 3 : height > 200 ? 2 : 1); }
          if (ball.y < camY + 300) { camY = ball.y - 300; height = Math.max(height, -camY); }
          api.hud(`Height: ${Math.floor(height)}`);
        },
        render(ctx) {
          const g = ctx.createLinearGradient(0, 0, 0, canvas.height);
          g.addColorStop(0, '#370617'); g.addColorStop(1, '#dc2f02');
          ctx.fillStyle = g; ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.save(); ctx.translate(0, -camY);
          pads.forEach(pd => { ctx.fillStyle = pd.ice ? '#caf0f8' : '#6a040f'; ctx.fillRect(pd.x - 40, pd.y, 80, 14); ctx.strokeStyle = '#000'; ctx.strokeRect(pd.x - 40, pd.y, 80, 14); });
          ctx.fillStyle = '#ffba08'; ctx.beginPath(); ctx.arc(ball.x, ball.y, 14, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#000'; ctx.stroke();
          ctx.restore();
        },
        destroy() {},
      };
    },
  });
})();
