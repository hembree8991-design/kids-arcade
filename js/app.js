/* ===== app.js — screens, hub/maps, game loop, pause, parent settings, multiplayer ===== */
(function () {
  const app = document.getElementById('app');
  const screens = {};
  document.querySelectorAll('.screen').forEach(s => { screens[s.id] = s; });

  const Session = {
    kidId: localStorage.getItem('kids_arcade_last_kid') || 'lucas',
    theme: 'hub',
    mp: { p1: null, p2: null },  // heroes chosen in multiplayer select
  };

  // ---------- Game registry (filled by games.js) ----------
  const Games = {};
  window.registerGame = function (def) { Games[def.id] = def; };

  // ---------- Screen manager ----------
  function showScreen(id, theme) {
    Object.values(screens).forEach(s => s.classList.remove('active'));
    screens[id].classList.add('active');
    app.dataset.screen = id;
    if (theme) { app.dataset.theme = theme; Session.theme = theme; ArcadeAudio.startMusic(theme); }
  }

  // ---------- World map: game tiles ----------
  const WORLD_META = {
    dora:   { theme: 'dora' },
    kratts: { theme: 'kratts' },
    msb:    { theme: 'msb' },
  };

  function buildWorldMaps() {
    document.querySelectorAll('.game-grid').forEach(grid => {
      const world = grid.dataset.world;
      grid.innerHTML = '';
      Object.values(Games).filter(g => g.world === world).forEach(g => {
        const tile = document.createElement('button');
        tile.className = 'game-tile';
        const profile = Store.getProfile(Session.kidId);
        const cleared = world === 'msb' && g.zone && profile.zoneCleared && profile.zoneCleared[g.zone];
        if (g.gated && !cleared) return; // Liz's Lab Challenge stays hidden until zone clear
        const stamped = cleared;
        tile.innerHTML = `<span class="tile-icon">${g.icon || '🎮'}</span><span>${g.title}</span>` +
          (g.tag ? `<span class="tile-tag">${g.tag}</span>` : '') +
          (stamped ? `<span class="stamp">✅</span>` : '');
        tile.addEventListener('click', () => startGame(g.id));
        grid.appendChild(tile);
      });
    });

    // Kratts level nodes
    const nodes = document.querySelector('#kratts-levels .level-nodes');
    if (nodes) {
      nodes.innerHTML = '';
      ['level-1', 'level-2', 'level-3'].forEach((lid, i) => {
        const b = document.createElement('button');
        b.className = 'level-node';
        b.textContent = `${i + 1}. ${['Savanna', 'Caverns', 'Fortress'][i]}`;
        b.addEventListener('click', () => startGame('canopy_dash', { level: lid }));
        nodes.appendChild(b);
      });
    }
  }

  // ---------- Active game state ----------
  let active = null; // { def, instance, canvas, ctx, level, startScore }

  function startGame(gameId, opts = {}) {
    const def = Games[gameId];
    if (!def) { console.warn('Unknown game', gameId); return; }
    stopGame();
    showScreen('game-overlay', def.world);
    document.getElementById('game-title').textContent = def.title;
    document.getElementById('game-score').textContent = '';
    document.getElementById('game-end').classList.add('hidden');

    const holder = document.getElementById('game-canvas-holder');
    const canvas = document.createElement('canvas');
    canvas.width = def.canvasW || 960;
    canvas.height = def.canvasH || 540;
    holder.appendChild(canvas);

    const instance = def.create(canvas, {
      kidId: Session.kidId,
      opts,
      mp: Session.mp,
      settings: Store.getSettings(),
      end: (score, stars) => endGame(gameId, score, stars),
      hud: (text) => { document.getElementById('game-score').textContent = text; },
    });
    active = { def, instance, canvas, ctx: canvas.getContext('2d'), optsRef: opts };
  }

  function stopGame() {
    if (active) {
      active.canvas.remove();
      if (active.instance && active.instance.destroy) active.instance.destroy();
      active = null;
    }
    paused = false;
    document.getElementById('pause-overlay').classList.add('hidden');
  }

  function endGame(gameId, score, stars) {
    const result = Store.recordScore(Session.kidId, gameId, score);
    document.getElementById('end-title').textContent = stars >= 3 ? '🌟 WOW!' : 'Great job!';
    document.getElementById('end-stats').innerHTML =
      `Score: <b>${score}</b> &nbsp; Stars: ${'⭐'.repeat(Math.min(3, stars || 1))}<br>` +
      `Best: <b>${result.best}</b>` +
      (result.isBest ? ' <span class="new-best">NEW BEST! 🎉</span>' : '');
    document.getElementById('game-end').classList.remove('hidden');
    ArcadeAudio.synth(result.isBest ? 'win' : 'correct');
  }

  document.getElementById('end-again').addEventListener('click', () => {
    const id = active ? active.def.id : null;
    const opts = active ? active.optsRef : {};
    startGame(id, opts);
  });
  document.getElementById('end-map').addEventListener('click', backToMap);
  document.getElementById('game-home-btn').addEventListener('click', backToMap);

  function backToMap() {
    stopGame();
    const world = active ? active.def.world : Session.theme;
    gotoWorld(world);
  }
  function gotoWorld(world) {
    if (world === 'hub') { showScreen('hub', 'hub'); return; }
    if (!world) world = { dora: 'dora-map', kratts: 'kratts-map', msb: 'msb-map' }[Session.theme] || 'hub';
    showScreen(world, WORLD_META[world.replace('-map', '')].theme);
    buildWorldMaps();
  }

  // ---------- Hub / kid switching / navigation buttons ----------
  document.querySelectorAll('#hub .kid-card').forEach(card => {
    card.addEventListener('click', () => {
      Session.kidId = card.dataset.kid;
      localStorage.setItem('kids_arcade_last_kid', Session.kidId);
      gotoWorld(card.dataset.goto);
    });
  });
  document.querySelectorAll('#kid-select .kid-card').forEach(card => {
    card.addEventListener('click', () => {
      Session.kidId = card.dataset.kid;
      localStorage.setItem('kids_arcade_last_kid', Session.kidId);
      showScreen('hub', 'hub');
    });
  });
  document.getElementById('switch-kid').addEventListener('click', () => showScreen('kid-select'));
  document.querySelectorAll('.back-btn[data-goto]').forEach(btn => {
    btn.addEventListener('click', () => {
      const dest = btn.dataset.goto;
      if (dest.endsWith('-map')) gotoWorld(dest); else showScreen(dest, dest === 'hub' ? 'hub' : Session.theme);
    });
  });

  // ---------- Pause (Start/Menu only) ----------
  let paused = false;
  const pauseOverlay = document.getElementById('pause-overlay');
  function showPause(notice) {
    if (!active) return;
    paused = true;
    document.getElementById('pause-notice').textContent = notice || '';
    document.getElementById('pause-notice').classList.toggle('hidden', !notice);
    pauseOverlay.classList.remove('hidden');
  }
  function hidePause() { paused = false; pauseOverlay.classList.add('hidden'); }
  document.getElementById('pause-resume').addEventListener('click', hidePause);
  document.getElementById('pause-restart').addEventListener('click', () => { hidePause(); startGame(active.def.id, active.optsRef || {}); });
  document.getElementById('pause-map').addEventListener('click', backToMap);

  // Controller disconnect mid-round -> pause with notice
  document.addEventListener('arcade:paddisconnected', () => {
    if (active) showPause('Controller disconnected — press any button or use keyboard to resume');
  });

  // ---------- Parent settings (hold 1.5s lock gate) ----------
  const settingsOverlay = document.getElementById('settings-overlay');
  const lockBtn = document.getElementById('parent-settings-btn');
  let holdStart = 0, holdTimer = null;

  function openSettings() {
    const s = Store.getSettings();
    document.getElementById('set-3lives').checked = s.threeLives;
    document.getElementById('set-boss').value = s.bossDifficulty;
    document.getElementById('set-sfx').value = s.sfxVolume * 100;
    document.getElementById('set-music').value = s.musicVolume * 100;
    document.getElementById('set-deadzone').value = s.deadzone * 100;
    document.getElementById('set-deadzone-val').textContent = s.deadzone.toFixed(2);
    settingsOverlay.classList.remove('hidden');
  }
  function startHold() { holdStart = performance.now(); cancelAnimationFrame(holdTimer); tickRing(); }
  function tickRing() {
    const el = lockBtn.querySelector('.lock-ring');
    const p = Math.min(1, (performance.now() - holdStart) / 1500);
    el.style.background = `conic-gradient(var(--focus) ${p * 360}deg, transparent 0deg)`;
    if (p >= 1) { el.style.background = ''; openSettings(); return; }
    holdTimer = requestAnimationFrame(tickRing);
  }
  function endHold() { lockBtn.querySelector('.lock-ring').style.background = ''; cancelAnimationFrame(holdTimer); }
  lockBtn.addEventListener('pointerdown', startHold);
  lockBtn.addEventListener('pointerup', endHold);
  lockBtn.addEventListener('pointerleave', endHold);
  document.getElementById('settings-close').addEventListener('click', () => settingsOverlay.classList.add('hidden'));

  // Settings wiring
  document.getElementById('set-3lives').addEventListener('change', e => { const s = Store.getSettings(); s.threeLives = e.target.checked; Store.saveSettings(s); });
  document.getElementById('set-boss').addEventListener('change', e => { const s = Store.getSettings(); s.bossDifficulty = e.target.value; Store.saveSettings(s); });
  document.getElementById('set-sfx').addEventListener('input', e => { const s = Store.getSettings(); s.sfxVolume = e.target.value / 100; Store.saveSettings(s); ArcadeAudio.init(s); });
  document.getElementById('set-music').addEventListener('input', e => { const s = Store.getSettings(); s.musicVolume = e.target.value / 100; Store.saveSettings(s); ArcadeAudio.init(s); });
  document.getElementById('set-deadzone').addEventListener('input', e => { const s = Store.getSettings(); s.deadzone = e.target.value / 100; Store.saveSettings(s); Input.setDeadzone(s.deadzone); document.getElementById('set-deadzone-val').textContent = s.deadzone.toFixed(2); });

  document.getElementById('settings-export').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(Store.exportSnapshot(), null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `kids-arcade-save-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
  });
  document.getElementById('settings-import').addEventListener('click', () => document.getElementById('settings-import-file').click());
  document.getElementById('settings-import-file').addEventListener('change', async e => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      Store.importSnapshot(JSON.parse(await file.text()));
      alert('Save imported! Reloading…');
      location.reload();
    } catch (err) {
      alert('Import failed: ' + err.message);
    }
  });

  function updateControllerStatus() {
    const pads = Input.state.padConnected.filter(Boolean).length;
    document.getElementById('controller-status').textContent =
      pads === 0 ? 'No controller connected' : `${pads} controller${pads > 1 ? 's' : ''} connected`;
  }
  document.addEventListener('arcade:padconnected', updateControllerStatus);
  document.addEventListener('arcade:paddisconnected', updateControllerStatus);

  // ---------- Multiplayer select ----------
  document.getElementById('multiplayer-btn').addEventListener('click', () => showScreen('mp-select'));
  document.querySelectorAll('.mp-choice').forEach(btn => {
    btn.addEventListener('click', () => {
      const p = btn.dataset.player;
      Session.mp[p === '1' ? 'p1' : 'p2'] = btn.dataset.hero;
      const panel = document.getElementById(p === '1' ? 'mp-p1' : 'mp-p2');
      panel.classList.add('ready');
      ArcadeAudio.synth('click');
      if (Session.mp.p1 && Session.mp.p2) startMultiplayer();
    });
  });
  function startMultiplayer() {
    startGame('canopy_dash', { level: 'level-1', twoPlayer: true });
  }
  document.getElementById('mp-start').addEventListener('click', () => {
    if (Session.mp.p1 && Session.mp.p2) startMultiplayer();
  });

  // ---------- Main loop ----------
  let lastT = performance.now();
  function loop(now) {
    const dt = Math.min(50, now - lastT);
    lastT = now;
    const frame = Input.poll(0);

    // Pause via Start/Menu only (buttons[9] / Escape / P)
    if (frame.pauseJustPressed) {
      if (paused) hidePause(); else if (active) showPause();
    }

    if (active && !paused) {
      if (active.instance.done) { /* ended via endGame already */ }
      else active.instance.update(dt, frame);
      if (active.instance.render && !active.instance.done) {
        active.ctx.clearRect(0, 0, active.canvas.width, active.canvas.height);
        active.instance.render(active.ctx);
      }
    }
    requestAnimationFrame(loop);
  }

  // ---------- Boot ----------
  window.Arcade = { showScreen, gotoWorld, startGame, Session, Games, refreshMaps: buildWorldMaps };

  function boot() {
    ArcadeAudio.init(Store.getSettings());
    Input.setDeadzone(Store.getSettings().deadzone);
    Sprites.paintDomCanvases();
    Sprites.preload(Object.keys(Sprites.MANIFEST));
    buildWorldMaps();
    showScreen('hub', 'hub');
    requestAnimationFrame(loop);
    // First user gesture unlocks audio contexts
    window.addEventListener('pointerdown', () => ArcadeAudio.init(Store.getSettings()), { once: true });
  }

  // games.js loads after this file; boot on DOM ready
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
