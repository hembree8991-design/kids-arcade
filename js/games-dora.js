/* ===== games-dora.js — Dora World mini-game stubs (age 2.5: zero fail states) ===== */
(function () {
  // Shared helper: convert mouse client coords -> canvas coords
  function canvasPos(canvas, mouse) {
    const r = canvas.getBoundingClientRect();
    return { x: (mouse.x - r.left) * (canvas.width / r.width), y: (mouse.y - r.top) * (canvas.height / r.height) };
  }

  function wobble(ctx, dx) { ctx.save(); ctx.translate(Math.sin(performance.now() / 40) * dx, 0); }

  /* ---------- 1. Backpack Match & Count (Learning) ---------- */
  registerGame({
    id: 'dora_match', title: 'Backpack Match & Count', world: 'dora', icon: '🎒', tag: 'Learning',
    create(canvas, api) {
      const N = 3 + Math.floor(Math.random() * 3); // 1-5 items target
      const items = [];      // draggable-ish items on the left
      const colors = ['#e6007e', '#00b4d8', '#ffd60a', '#7ae582', '#ff6b35'];
      let round = 1, score = 0, done = false, celebrate = 0;
      for (let i = 0; i < 5; i++) items.push({ x: 80 + (i % 3) * 90, y: 120 + Math.floor(i / 3) * 90, c: colors[i % 5], taken: false });

      return {
        get score() { return score; }, get stars() { return round > 3 ? 3 : round > 2 ? 2 : 1; }, get done() { return done; },
        update(dt, frame) {
          if (celebrate > 0) { celebrate -= dt; if (celebrate <= 0) { round++; if (round > 4) { done = true; api.end(score, 3); } else resetRound(); } return; }
          if (frame.mouse.justPressed) {
            const p = canvasPos(canvas, frame.mouse);
            const it = items.find(it => !it.taken && Math.hypot(it.x - p.x, it.y - p.y) < 45);
            if (it) {
              it.taken = true; score += 10;
              ArcadeAudio.speak(String(items.filter(i => i.taken).length));
              ArcadeAudio.synth('pop');
              api.hud(`Items: ${items.filter(i => i.taken).length} / ${N}`);
              if (items.filter(i => i.taken).length >= N) { celebrate = 1200; ArcadeAudio.synth('win'); }
            }
          }
        },
        render(ctx) {
          // backpack
          Sprites.draw(ctx, 'dora_backpack', 700, 180, 180, 180);
          ctx.fillStyle = '#fff'; ctx.font = 'bold 40px sans-serif'; ctx.textAlign = 'center';
          ctx.fillText(`Put ${N} things in the backpack!`, 480, 60);
          items.forEach(it => { if (!it.taken) { ctx.fillStyle = it.c; ctx.beginPath(); ctx.arc(it.x, it.y, 34, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#000'; ctx.lineWidth = 3; ctx.stroke(); } });
          if (celebrate > 0) { ctx.font = 'bold 64px sans-serif'; ctx.fillText('⭐ GOLD STAR! ⭐', 480, 320); }
        },
        destroy() {},
      };
      function resetRound() { items.forEach(i => i.taken = false); api.hud(''); }
    },
  });

  /* ---------- 2. Shape Bridge (Learning) ---------- */
  registerGame({
    id: 'dora_bridge', title: 'Shape Bridge', world: 'dora', icon: '🌉', tag: 'Learning',
    create(canvas, api) {
      const shapes = [
        { s: 'circle', color: '#e6007e' }, { s: 'square', color: '#00b4d8' },
        { s: 'triangle', color: '#ffd60a' }, { s: 'star', color: '#7ae582' },
      ];
      let placed = 0, score = 0, done = false, walker = 0, celebrating = false;

      return {
        get score() { return score; }, get stars() { return 3; }, get done() { return done; },
        update(dt, frame) {
          if (celebrating) { walker += dt * 0.15; if (walker > 480) { done = true; api.end(score, 3); } return; }
          if (frame.mouse.justPressed) {
            const p = canvasPos(canvas, frame.mouse);
            const idx = shapes.findIndex((_, i) => p.x > 60 + i * 150 && p.x < 180 + i * 150 && p.y > 420 && p.y < 520);
            if (idx === placed) { placed++; score += 15; ArcadeAudio.synth('correct'); ArcadeAudio.speak(shapes[idx].s); api.hud(`Slabs: ${placed}/4`); if (placed === 4) celebrating = true; }
            else if (idx >= 0) ArcadeAudio.synth('wrong');
          }
        },
        render(ctx) {
          // river + broken bridge
          ctx.fillStyle = '#48cae4'; ctx.fillRect(240, 250, 480, 120);
          ctx.fillStyle = '#8d6e63'; ctx.fillRect(140, 250, 100, 30); ctx.fillRect(720, 250, 100, 30);
          for (let i = 0; i < 4; i++) {
            const sx = 300 + i * 100;
            if (i < placed) { ctx.fillStyle = shapes[i].color; ctx.fillRect(sx, 250, 90, 30); ctx.strokeStyle = '#000'; ctx.strokeRect(sx, 250, 90, 30); }
            else { ctx.strokeStyle = '#fff'; ctx.setLineDash([6, 6]); ctx.strokeRect(sx, 250, 90, 30); ctx.setLineDash([]); }
          }
          // shape palette
          shapes.forEach((sh, i) => {
            const cx = 120 + i * 150, cy = 470;
            ctx.fillStyle = sh.color; ctx.strokeStyle = '#000'; ctx.lineWidth = 3;
            if (sh.s === 'circle') { ctx.beginPath(); ctx.arc(cx, cy, 40, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
            else if (sh.s === 'square') { ctx.fillRect(cx - 35, cy - 35, 70, 70); ctx.strokeRect(cx - 35, cy - 35, 70, 70); }
            else if (sh.s === 'triangle') { ctx.beginPath(); ctx.moveTo(cx, cy - 40); ctx.lineTo(cx + 40, cy + 35); ctx.lineTo(cx - 40, cy + 35); ctx.closePath(); ctx.fill(); ctx.stroke(); }
            else { star(ctx, cx, cy, 42, 20); ctx.fill(); ctx.stroke(); }
          });
          // walker (simple explorer dot w/ hat) crossing to pyramid
          Sprites.draw(ctx, 'dora_pyd', 780, 170, 120, 110);
          const wx = celebrating ? 160 + walker : 160;
          ctx.fillStyle = '#ff8c00'; ctx.beginPath(); ctx.arc(wx, 235, 18, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#000'; ctx.stroke();
          ctx.fillStyle = '#fff'; ctx.font = 'bold 32px sans-serif'; ctx.textAlign = 'center';
          ctx.fillText('Build the bridge to the pyramid!', 480, 60);
        },
        destroy() {},
      };
      function star(ctx, cx, cy, R, r) {
        ctx.beginPath();
        for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? r : R; ctx[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * rad, cy + Math.sin(a) * rad); }
        ctx.closePath();
      }
    },
  });

  /* ---------- 3. Swiper, No Swiping! (Non-Learning) ---------- */
  registerGame({
    id: 'dora_swiper', title: 'Swiper, No Swiping!', world: 'dora', icon: '🦊', tag: 'Fun',
    create(canvas, api) {
      const spots = ['behind the tree', 'under the rock', 'in the grass', 'near the river', 'up the hill'];
      let clearance = 0, taps = 0, tapped = false, score = 0, done = false, showTaps = 0;
      const fox = { x: 820, y: 400 };

      return {
        get score() { return score; }, get stars() { return clearance >= 5 ? 3 : 2; }, get done() { return done; },
        update(dt, frame) {
          if (showTaps > 0) showTaps -= dt;
          if (frame.mouse.justPressed) {
            const p = canvasPos(canvas, frame.mouse);
            taps++; showTaps = 600;
            ArcadeAudio.synth('pop');
            if (!tapped && Math.hypot(p.x - fox.x, p.y - fox.y) < 90) {
              tapped = true; score += 20;
              ArcadeAudio.speak('Swiper no swiping!');
              setTimeout(() => { clearance++; api.hud(`Swipers stopped: ${clearance}/5`); if (clearance >= 5) { done = true; api.end(score, 3); } else respawn(); }, 900);
            }
          }
        },
        render(ctx) {
          ctx.fillStyle = '#90be6d'; ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.fillStyle = '#fff'; ctx.font = 'bold 36px sans-serif'; ctx.textAlign = 'center';
          ctx.fillText(`Where is Swiper? (${spots[clearance % spots.length]})`, 480, 60);
          ctx.font = 'bold 100px sans-serif';
          ctx.fillText('🦊', fox.x, fox.y + 30);
          if (tapped) ctx.fillText('🚫', fox.x, fox.y - 60);
          if (showTaps > 0) { ctx.font = 'bold 28px sans-serif'; ctx.fillText(`taps: ${taps}`, 100, 500); }
        },
        destroy() {},
      };
      function respawn() { fox.x = 150 + Math.random() * 660; fox.y = 200 + Math.random() * 250; tapped = false; taps = 0; }
    },
  });

  /* ---------- 4. Bubble & Star Pop (Non-Learning, endless) ---------- */
  registerGame({
    id: 'dora_pop', title: 'Bubble & Star Pop', world: 'dora', icon: '🫧', tag: 'Fun',
    create(canvas, api) {
      const bubbles = [];
      let pops = 0, score = 0, rainbow = 0;
      const PENTA = [523, 587, 659, 784, 880, 1046];
      for (let i = 0; i < 8; i++) bubbles.push(newBubble());

      return {
        get score() { return score; }, get stars() { return score > 300 ? 3 : score > 150 ? 2 : 1; }, get done() { return false; },
        update(dt, frame) {
          if (rainbow > 0) rainbow -= dt;
          bubbles.forEach(b => { b.y -= b.v * dt / 16; if (b.y < -40) Object.assign(b, newBubble()); });
          if (frame.mouse.justPressed) {
            const p = canvasPos(canvas, frame.mouse);
            const b = bubbles.find(b => Math.hypot(b.x - p.x, b.y - p.y) < b.r + 14);
            if (b) {
              pops++; score += 10;
              ArcadeAudio.synth('pop'); // pentatonic chime
              api.hud(`Pops: ${pops}`);
              if (pops % 10 === 0) { rainbow = 1500; score += 50; }
              Object.assign(b, newBubble());
            }
          }
        },
        render(ctx) {
          const g = ctx.createLinearGradient(0, 0, 0, canvas.height);
          g.addColorStop(0, '#caf0f8'); g.addColorStop(1, '#0077b6');
          ctx.fillStyle = g; ctx.fillRect(0, 0, canvas.width, canvas.height);
          bubbles.forEach(b => {
            if (b.star) { ctx.font = `${b.r * 2}px sans-serif`; ctx.textAlign = 'center'; ctx.fillText('⭐', b.x, b.y + b.r * 0.7); }
            else {
              ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 3;
              ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            }
          });
          if (rainbow > 0) { ctx.font = 'bold 70px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('🌈 RAINBOW STAR! 🌈', 480, 300); }
        },
        destroy() {},
      };
      function newBubble() {
        return { x: 60 + Math.random() * 840, y: 560 + Math.random() * 100, r: 26 + Math.random() * 26, v: 0.4 + Math.random() * 0.8, star: Math.random() < 0.25 };
      }
    },
  });
})();
