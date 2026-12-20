/* ===== sprites.js — sprite loading, chroma-key green screen, sheet frames, fallbacks ===== */
(function () {
  // Frame regions are fractional [x0, y0, x1, y1] of the source sheet.
  // All sprites face RIGHT; the engine flips with ctx.scale(-1, 1).
  const SPRITE_MANIFEST = {
    // Hub portraits
    hub_dora:     { path: 'assets/private/hub/hub_dora.png',     fb: { shape: 'round',  color: '#ff8c00', label: 'DORA' } },
    hub_lucas:    { path: 'assets/private/hub/hub_lucas.png',    fb: { shape: 'round',  color: '#8cc63f', label: 'LUCAS' } },
    hub_daughter: { path: 'assets/private/hub/hub_daughter.png', fb: { shape: 'round',  color: '#9d4edd', label: 'SISTER' } },

    // ---- Canopy Dash: backgrounds (no chroma; full scenes, tiled horizontally) ----
    savanna_bg_far:  { path: 'assets/background/platformer/savannah/3.jpeg' },
    savanna_bg_mid:  { path: 'assets/background/platformer/savannah/1.jpeg' },
    savanna_bg_near: { path: 'assets/background/platformer/savannah/2.jpeg' },

    // ---- Canopy Dash: heroes (green-screen sheet, Chris top / Martin bottom) ----
    // Frame rects measured from pixel content; bottoms aligned to the foot line
    // so sprites sit flush on tiles (engine bottom-anchors at hitbox bottom).
    player_lucas: {
      path: 'assets/characters/kris_martin/Gemini_Generated_Image_7e6d20958208c4a8.jpeg',
      chroma: true,
      frames: {
        // Chris (green vest) — row 1: 8-frame run cycle; row 2: jump/crouch poses
        run:  [8, [0, 0.028, 1, 0.246]],
        jump: [[0.3486, 0.2599, 0.4382, 0.4894]],
        fall: [[0.5621, 0.2798, 0.6540, 0.4894]],
        crouch: [[0.2329, 0.3274, 0.3114, 0.4907]],
        // feet-planted "ready/sneak" pose (engine adds a gentle bob)
        idle: [[0.6730, 0.3399, 0.7612, 0.4907]],
      },
    },
    player_daughter: {
      path: 'assets/characters/kris_martin/Gemini_Generated_Image_7e6d20958208c4a8.jpeg',
      chroma: true,
      frames: {
        // Martin (blue vest) — row 3: 8-frame run cycle; row 4: jump/crouch poses
        run:  [8, [0, 0.5238, 1, 0.7427]],
        jump: [[0.3486, 0.7573, 0.4375, 0.9868]],
        fall: [[0.5577, 0.7890, 0.6555, 0.9881]],
        crouch: [[0.2321, 0.8261, 0.3099, 0.9894]],
        idle: [[0.6730, 0.8380, 0.7604, 0.9901]],
      },
    },

    // ---- Canopy Dash: enemies (green-screen sheet) ----
    savanna_beetle: {
      path: 'assets/enemies/Gemini_Generated_Image_df02634da9763eca.jpeg',
      chroma: true,
      frames: {
        // 5 walk frames + flattened stomp frame (y trimmed to foot line 0.3695)
        walk: [
          [0.0205, 0.2189, 0.176, 0.3695], [0.186, 0.2189, 0.3371, 0.3695],
          [0.349, 0.2189, 0.4959, 0.3695], [0.5033, 0.2189, 0.6529, 0.3695],
          [0.66, 0.2189, 0.8114, 0.3695],
        ],
        stomp: [[0.8162, 0.2692, 0.9803, 0.3704]],
      },
    },
    meerkat_scout: {
      path: 'assets/enemies/Gemini_Generated_Image_df02634da9763eca.jpeg',
      chroma: true,
      frames: {
        // 7-frame idle/peek/crouch/hop/run cycle (y trimmed to foot line)
        walk: [
          [0.0212, 0.5106, 0.119, 0.8067], [0.1403, 0.5106, 0.237, 0.8067],
          [0.2444, 0.5106, 0.3955, 0.8067], [0.3958, 0.5106, 0.539, 0.8067],
          [0.539, 0.5106, 0.682, 0.8067], [0.682, 0.5106, 0.825, 0.8067],
          [0.825, 0.5106, 0.969, 0.8067],
        ],
        stomp: [[0.0212, 0.5106, 0.119, 0.8067]],
      },
    },

    // ---- Canopy Dash: props & tiles ----
    // Thorns sheet: 2nd row has 4 spiky bush variants (y-trimmed)
    thorn_bush: {
      path: 'assets/platformer_props/savannah_props/Gemini_Generated_Image_2ed426d37f60272d.jpeg',
      chroma: true,
      frames: { variants: [4, [0, 0.2321, 1, 0.4339]] },
    },
    // Caverns/props sheet: crates bottom-left, trimmed to content
    crate_break: {
      path: 'assets/platformer_props/savannah_props/Gemini_Generated_Image (20).jpeg',
      chroma: true,
      frames: {
        intact: [[0.0387, 0.7989, 0.1243, 0.9563]],
        shake:  [[0.1577, 0.7989, 0.2388, 0.9563]],
        broken: [[0.2649, 0.7857, 0.3594, 0.9643]],
      },
    },
    // Grass platform tile sheet (22). The art is a tapered island chunk, so it
    // can't tile vertically — the engine fills ground with solid dirt and uses
    // only the top grass strip ('cap') on exposed ground tops.
    grass_tile: {
      path: 'assets/platformer_props/savannah_props/Gemini_Generated_Image (22).jpeg',
      chroma: true,
      frames: {
        tile: [[0.6429, 0.0582, 0.6972, 0.1892]],
        cap:  [[0.6429, 0.0582, 0.6972, 0.098]],
      },
    },

    // Legacy single-image entries (kept for other worlds / fallbacks)
    dora_backpack: { path: 'assets/private/dora/dora_backpack.png', fb: { shape: 'box', color: '#e6007e', label: 'BACKPACK' } },
    dora_pyd:      { path: 'assets/private/dora/dora_pyd.png',      fb: { shape: 'tri', color: '#ffd23f', label: 'PYRAMID' } },
    aviva_beacon:  { path: 'assets/private/kratts/platformer/aviva_beacon.png', fb: { shape: 'tri', color: '#7ae582', label: 'BEACON' } },
    goal_flag:     { path: 'assets/private/kratts/platformer/goal_flag.png',   fb: { shape: 'flag', color: '#ff6b35', label: 'GOAL' } },
    enemy_beetle:  { path: 'assets/private/kratts/platformer/enemy_beetle.png', fb: { shape: 'blob', color: '#8b4513', label: 'ENEMY' } },
    msb_bus:       { path: 'assets/private/msb/msb_bus.png', fb: { shape: 'box', color: '#ffd60a', label: 'BUS' } },
  };

  const cache = {};    // id -> { img, sheet (chromaked canvas), failed }
  const bgCache = {};  // id -> HTMLImageElement (backgrounds, no chroma)

  function processImage(id) {
    if (cache[id] !== undefined) return Promise.resolve(cache[id]);
    const entry = SPRITE_MANIFEST[id];
    return new Promise(resolve => {
      if (!entry) { cache[id] = { img: null, failed: true }; resolve(cache[id]); return; }
      const img = new Image();
      img.onload = () => {
        if (entry.chroma) {
          const cv = document.createElement('canvas');
          cv.width = img.naturalWidth; cv.height = img.naturalHeight;
          const cx = cv.getContext('2d');
          cx.drawImage(img, 0, 0);
          try {
            const data = cx.getImageData(0, 0, cv.width, cv.height);
            chromaKey(data);
            cx.putImageData(data, 0, 0);
          } catch (e) { /* taint etc. — keep original */ }
          entry.sheet = cv; // frameRegion reads dimensions from the manifest entry
          cache[id] = { img: null, sheet: cv, failed: false };
        } else {
          bgCache[id] = img;
          cache[id] = { img, failed: false };
        }
        resolve(cache[id]);
      };
      img.onerror = () => { cache[id] = { img: null, failed: true }; resolve(cache[id]); }; // graceful per-asset fallback
      img.src = entry.path;
    });
  }

  // Green-screen removal + edge de-spill.
  // Background is pure green (~rgb(10,252,0)); characters contain olive greens
  // (e.g. Chris's vest ~rgb(96,128,64)), so thresholds are strict.
  function chromaKey(data) {
    const d = data.data, n = d.length / 4;
    const alpha = new Uint8Array(n);
    for (let i = 0, p = 0; i < d.length; i += 4, p++) {
      const r = d[i], g = d[i + 1], b = d[i + 2];
      const bg = g > 140 && g > r * 1.5 && g > b * 1.5 && r < 160 && b < 160;
      if (bg) { d[i + 3] = 0; continue; }
      // de-spill: tame residual green fringe on semi-transparent edge pixels only
      if (g > 170 && g > r * 1.2 && g > b * 1.2) d[i + 1] = Math.max(r, b);
      alpha[p] = 1;
    }
    // pass 2: erode green fringe — remove green-dominant pixels that touch transparency.
    // Vest interiors are safe: their neighbors are all opaque.
    const W = data.width;
    for (let p = 0; p < n; p++) {
      if (!alpha[p]) continue;
      const i = p * 4, r = d[i], g = d[i + 1], b = d[i + 2];
      if (!(g > r && g > b)) continue;
      const x = p % W, y = (p / W) | 0;
      let clear = 0;
      if (x > 0 && !alpha[p - 1]) clear++;
      if (x < W - 1 && !alpha[p + 1]) clear++;
      if (y > 0 && !alpha[p - W]) clear++;
      if (y < (data.height - 1) && !alpha[p + W]) clear++;
      if (clear >= 2) { d[i + 3] = 0; alpha[p] = 0; }
      else if (clear === 1) d[i + 3] = 90; // fade single-touch fringe
    }
  }

  // Cut a named frame from a chroma-keyed sheet. Spec forms:
  //   [n, [x0,y0,x1,y1]]              -> n evenly spaced cells (cycle by frameIndex)
  //   [[x0,y0,x1,y1], ...]            -> explicit per-frame rects (cycle by frameIndex)
  function frameRegion(entry, name, frameIndex = 0) {
    const spec = entry.frames && entry.frames[name];
    if (!spec) return null;
    const w = entry.sheet ? entry.sheet.width : 1, h = entry.sheet ? entry.sheet.height : 1;
    if (typeof spec[0] === 'number') {
      const [n, [x0, y0, x1, y1]] = spec;
      const cw = (x1 - x0) * w / n;
      return { sx: x0 * w + (frameIndex % n) * cw, sy: y0 * h, sw: cw, sh: (y1 - y0) * h };
    }
    const i = ((frameIndex % spec.length) + spec.length) % spec.length;
    const [x0, y0, x1, y1] = spec[i];
    return { sx: x0 * w, sy: y0 * h, sw: (x1 - x0) * w, sh: (y1 - y0) * h };
  }

  // Draw logical sprite (optionally a named sheet frame) at x,y,w,h.
  function drawSprite(ctx, id, x, y, w, h, facingRight = true, frameName = null, frameIndex = 0) {
    const entry = SPRITE_MANIFEST[id];
    const cached = cache[id];
    ctx.save();
    if (!facingRight) { ctx.translate(x + w, 0); ctx.scale(-1, 1); x = 0; }

    const source = cached && (cached.sheet || cached.img);
    if (source && entry && entry.frames && frameName) {
      const reg = frameRegion(entry, frameName, frameIndex);
      if (reg) {
        ctx.drawImage(source, reg.sx, reg.sy, reg.sw, reg.sh, x, y, w, h);
        ctx.restore(); return;
      }
    }
    if (source) { ctx.drawImage(source, x, y, w, h); ctx.restore(); return; }

    // Fallback: labeled placeholder recipe
    if (entry && entry.fb) drawFallback(ctx, x, y, w, h, entry.fb);
    else drawFallback(ctx, x, y, w, h, { shape: 'box', color: '#999', label: id });
    ctx.restore();
  }

  // ---- Canvas placeholder recipes ----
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
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.arc(cx - w * 0.15, cy - h * 0.1, w * 0.09, 0, Math.PI * 2); ctx.arc(cx + w * 0.15, cy - h * 0.1, w * 0.09, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#000';
        ctx.beginPath(); ctx.arc(cx - w * 0.13, cy - h * 0.1, w * 0.035, 0, Math.PI * 2); ctx.arc(cx + w * 0.17, cy - h * 0.1, w * 0.035, 0, Math.PI * 2); ctx.fill();
        break;
      case 'hero':
        roundRect(ctx, x + w * 0.2, y + h * 0.3, w * 0.6, h * 0.62, w * 0.12); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(cx, y + h * 0.24, w * 0.26, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#000';
        ctx.beginPath(); ctx.arc(cx + w * 0.1, y + h * 0.2, w * 0.045, 0, Math.PI * 2); ctx.fill();
        break;
      case 'flag':
        ctx.strokeStyle = '#333'; ctx.lineWidth = Math.max(2, w * 0.07);
        ctx.beginPath(); ctx.moveTo(x + w * 0.3, y + h * 0.9); ctx.lineTo(x + w * 0.3, y + h * 0.1); ctx.stroke();
        ctx.fillStyle = recipe.color;
        ctx.beginPath(); ctx.moveTo(x + w * 0.3, y + h * 0.1); ctx.lineTo(x + w * 0.85, y + h * 0.25); ctx.lineTo(x + w * 0.3, y + h * 0.42); ctx.closePath(); ctx.fill();
        break;
    }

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

    preload(ids) { ids.forEach(id => processImage(id)); },

    // Back-compat simple draw (whole image / fallback recipe)
    draw(ctx, id, x, y, w, h, facingRight = true) {
      drawSprite(ctx, id, x, y, w, h, facingRight, null, 0);
    },

    // Animated sheet-frame draw
    drawFrame(ctx, id, frameName, x, y, w, h, opts = {}) {
      drawSprite(ctx, id, x, y, w, h, opts.facingRight !== false, frameName, opts.frameIndex || 0);
    },

    // Is a real (non-fallback) image available for this id?
    has(id) { const c = cache[id]; return !!(c && (c.img || c.sheet)); },

    // Background image element (for parallax tiling), or null
    background(id) { return bgCache[id] || null; },

    paintDomCanvases(root = document) {
      root.querySelectorAll('canvas[data-sprite]').forEach(cv => {
        const id = cv.dataset.sprite;
        const ctx = cv.getContext('2d');
        const entry = SPRITE_MANIFEST[id];
        processImage(id).then(cached => {
          ctx.clearRect(0, 0, cv.width, cv.height);
          const src = cached.sheet || cached.img;
          if (src && entry && entry.frames) drawSprite(ctx, id, 0, 0, cv.width, cv.height, true, Object.keys(entry.frames)[0], 0);
          else if (src) ctx.drawImage(src, 0, 0, cv.width, cv.height);
          else drawFallback(ctx, 0, 0, cv.width, cv.height, entry ? entry.fb : { shape: 'box', color: '#999', label: id });
        });
      });
    },
  };

  window.Sprites = Sprites;
})();
