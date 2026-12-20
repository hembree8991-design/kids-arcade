/* ===== sprites.js — per-asset private->placeholder fallback + canvas draw recipes ===== */
(function () {
  // Logical ID -> private relative path. On 404, the fallback recipe below is drawn.
  // All sprites face RIGHT; the engine flips with ctx.scale(-1, 1).
  const SPRITE_MANIFEST = {
    // Hub portraits
    hub_dora:     { path: 'assets/private/hub/hub_dora.png',     fb: { shape: 'round',  color: '#ff8c00', label: 'DORA' } },
    hub_lucas:    { path: 'assets/private/hub/hub_lucas.png',    fb: { shape: 'round',  color: '#8cc63f', label: 'LUCAS' } },
    hub_daughter: { path: 'assets/private/hub/hub_daughter.png', fb: { shape: 'round',  color: '#9d4edd', label: 'SISTER' } },

    // Dora world
    dora_backpack: { path: 'assets/private/dora/dora_backpack.png', fb: { shape: 'box', color: '#e6007e', label: 'BACKPACK' } },
    dora_pyd:      { path: 'assets/private/dora/dora_pyd.png',      fb: { shape: 'tri', color: '#ffd23f', label: 'PYRAMID' } },

    // Platformer heroes (states as sub-names: idle/run/jump_rise/jump_fall/land_squash/hurt/disc_attack)
    player_lucas:    { path: 'assets/private/kratts/platformer/player_lucas.png',    fb: { shape: 'hero', color: '#ff6b35', label: 'LUCAS' } },
    player_daughter: { path: 'assets/private/kratts/platformer/player_daughter.png', fb: { shape: 'hero', color: '#c77dff', label: 'SISTER' } },

    // Platformer interactables
    crate_break: { path: 'assets/private/kratts/platformer/crate_break.png', fb: { shape: 'box',  color: '#a0522d', label: '#' } },
    crate_supply:{ path: 'assets/private/kratts/platformer/crate_supply.png',fb: { shape: 'box',  color: '#ffd60a', label: '?' } },
    aviva_beacon:{ path: 'assets/private/kratts/platformer/aviva_beacon.png',fb: { shape: 'tri',  color: '#7ae582', label: 'BEACON' } },
    goal_flag:   { path: 'assets/private/kratts/platformer/goal_flag.png',   fb: { shape: 'flag', color: '#ff6b35', label: 'GOAL' } },
    enemy_beetle:{ path: 'assets/private/kratts/platformer/enemy_beetle.png',fb: { shape: 'blob', color: '#8b4513', label: 'ENEMY' } },

    // MSB world
    msb_bus: { path: 'assets/private/msb/msb_bus.png', fb: { shape: 'box', color: '#ffd60a', label: 'BUS' } },
  };

  const cache = {}; // id -> { img: HTMLImageElement|null, failed: bool }

  function loadImage(id) {
    if (cache[id] !== undefined) return Promise.resolve(cache[id]);
    const entry = SPRITE_MANIFEST[id];
    return new Promise(resolve => {
      if (!entry) { cache[id] = { img: null, failed: true }; resolve(cache[id]); return; }
      const img = new Image();
      img.onload = () => { cache[id] = { img, failed: false }; resolve(cache[id]); };
      img.onerror = () => { cache[id] = { img: null, failed: true }; resolve(cache[id]); }; // graceful per-asset fallback
      img.src = entry.path;
    });
  }

  // ---- Canvas placeholder recipes: bold, cartoony, labeled ----
  function drawFallback(ctx, x, y, w, h, recipe) {
    ctx.save();
    const cx = x + w / 2, cy = y + h / 2;
    ctx.lineWidth = Math.max(2, w * 0.05);
    ctx.strokeStyle = 'rgba(0,0,0,0.55)';
    ctx.fillStyle = recipe.color;

    switch (recipe.shape) {
      case 'round':
        ctx.beginPath(); ctx.arc(cx, cy, Math.min(w, h) * 0.44, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        break;
      case 'box':
        roundRect(ctx, x + w * 0.06, y + h * 0.06, w * 0.88, h * 0.88, w * 0.1); ctx.fill(); ctx.stroke();
        break;
      case 'tri':
        ctx.beginPath(); ctx.moveTo(cx, y + h * 0.08); ctx.lineTo(x + w * 0.92, y + h * 0.9); ctx.lineTo(x + w * 0.08, y + h * 0.9); ctx.closePath(); ctx.fill(); ctx.stroke();
        break;
      case 'blob':
        ctx.beginPath(); ctx.ellipse(cx, cy, w * 0.45, h * 0.36, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        // eyes
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.arc(cx - w * 0.15, cy - h * 0.1, w * 0.09, 0, Math.PI * 2); ctx.arc(cx + w * 0.15, cy - h * 0.1, w * 0.09, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#000';
        ctx.beginPath(); ctx.arc(cx - w * 0.13, cy - h * 0.1, w * 0.035, 0, Math.PI * 2); ctx.arc(cx + w * 0.17, cy - h * 0.1, w * 0.035, 0, Math.PI * 2); ctx.fill();
        break;
      case 'hero':
        // Simple adventurer: head + body, facing right (nose bump on right side)
        roundRect(ctx, x + w * 0.2, y + h * 0.3, w * 0.6, h * 0.62, w * 0.12); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(cx, y + h * 0.24, w * 0.26, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#000';
        ctx.beginPath(); ctx.arc(cx + w * 0.1, y + h * 0.2, w * 0.045, 0, Math.PI * 2); ctx.fill(); // eye on right = facing right
        break;
      case 'flag':
        ctx.strokeStyle = '#333'; ctx.lineWidth = Math.max(2, w * 0.07);
        ctx.beginPath(); ctx.moveTo(x + w * 0.3, y + h * 0.9); ctx.lineTo(x + w * 0.3, y + h * 0.1); ctx.stroke();
        ctx.fillStyle = recipe.color;
        ctx.beginPath(); ctx.moveTo(x + w * 0.3, y + h * 0.1); ctx.lineTo(x + w * 0.85, y + h * 0.25); ctx.lineTo(x + w * 0.3, y + h * 0.42); ctx.closePath(); ctx.fill();
        break;
    }

    // Label
    if (recipe.label) {
      ctx.fillStyle = '#fff';
      ctx.strokeStyle = 'rgba(0,0,0,0.7)';
      ctx.lineWidth = Math.max(2, w * 0.04);
      ctx.font = `bold ${Math.max(10, Math.floor(h * 0.18))}px sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.strokeText(recipe.label, cx, y + h * 0.72);
      ctx.fillText(recipe.label, cx, y + h * 0.72);
    }
    ctx.restore();
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  const Sprites = {
    MANIFEST: SPRITE_MANIFEST,

    // Preload a list of ids (fire and forget; failures resolve to fallback)
    preload(ids) { ids.forEach(id => loadImage(id)); },

    // Draw logical sprite at x,y,w,h. Flips horizontally if facing < 0.
    // Falls back to the labeled placeholder canvas recipe on missing file.
    draw(ctx, id, x, y, w, h, facingRight = true) {
      const entry = SPRITE_MANIFEST[id];
      const cached = cache[id];
      ctx.save();
      if (!facingRight) {
        ctx.translate(x + w, 0);
        ctx.scale(-1, 1);
        x = 0;
      }
      if (cached && cached.img) {
        ctx.drawImage(cached.img, x, y, w, h);
      } else if (entry && entry.fb) {
        drawFallback(ctx, x, y, w, h, entry.fb);
      } else {
        // Unknown id: generic gray box
        drawFallback(ctx, x, y, w, h, { shape: 'box', color: '#999', label: id });
      }
      ctx.restore();
    },

    // Paint any [data-sprite] canvas in the DOM with its fallback (hub portraits)
    paintDomCanvases(root = document) {
      root.querySelectorAll('canvas[data-sprite]').forEach(cv => {
        const id = cv.dataset.sprite;
        const ctx = cv.getContext('2d');
        const entry = SPRITE_MANIFEST[id];
        loadImage(id).then(cached => {
          ctx.clearRect(0, 0, cv.width, cv.height);
          if (cached.img) ctx.drawImage(cached.img, 0, 0, cv.width, cv.height);
          else drawFallback(ctx, 0, 0, cv.width, cv.height, entry ? entry.fb : { shape: 'box', color: '#999', label: id });
        });
      });
    },
  };

  window.Sprites = Sprites;
})();
