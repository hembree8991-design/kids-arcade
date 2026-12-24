// Wild Kratts skin (?skin=kratts): the Zachbot enemy roster and the four
// modular savanna panels, chroma-keyed at runtime with the same pipeline as
// charskin.js. Opt-in and fully optional — every sheet is fetched lazily and
// any failure leaves the procedural pixel cast in place, so the smoke bot,
// share card and offline play never depend on these files.
//
// Provenance: the frame rects below were measured programmatically (per-cell
// bounding boxes over the green-screen masks) during the Canopy Dash era —
// they live on in the canopy-dash-archive branch's sprites.js manifest. The
// rects are FRACTIONAL, so the half-res sheets in public/added_assets/ need
// no re-measurement. All sprites face RIGHT; the engine flips as needed.

import { keyOutGreen } from './charskin.js';

// Works from a raw static server (public/added_assets/…) and from Vite
// (public/ contents are served at the root), whichever the page is under.
async function loadSheet(file) {
  for (const url of [`added_assets/${file}`, `public/added_assets/${file}`]) {
    try {
      const res = await fetch(url);
      if (res.ok) return await createImageBitmap(await res.blob());
    } catch { /* try the other location */ }
  }
  throw new Error(`kratts sheet not found: ${file}`);
}

// Each sheet: h = display height (px) of its tallest frame; every frame in
// the sheet shares that uniform scale so body sizes stay consistent.
// 1:1 Mario archetypes: walker=Koopa/heavy, porcupine=Spiny, vine=Piranha
// Plant, rotor drone=Paratroopa, net gunner=Hammer Bro. (The Zachbot turret
// sheet ships with torpedo frames but no enemy class fits it yet — reserved.)
const ENEMY_SHEETS = [
  {
    id: 'walker', file: 'zachbot_walker.jpeg', h: 18,
    frames: {
      walk: [
        [0.026, 0.381, 0.1291, 0.627], [0.1429, 0.3823, 0.2545, 0.623],
        [0.266, 0.3823, 0.3683, 0.6257], [0.3891, 0.381, 0.487, 0.6243],
        [0.5074, 0.3823, 0.6057, 0.6257], [0.619, 0.3836, 0.7251, 0.623],
      ],
      stomp: [[0.8571, 0.4967, 0.984, 0.6362]], // downed wreck pile
    },
  },
  {
    id: 'porcupine', file: 'spiked_porcupine_bot.jpeg', h: 14,
    frames: {
      walk: [
        [0.026, 0.5139, 0.1332, 0.6746], [0.1473, 0.5126, 0.2526, 0.6733],
        [0.2686, 0.5159, 0.375, 0.6726], [0.3903, 0.5132, 0.4948, 0.6746],
        [0.5123, 0.5165, 0.6176, 0.6733],
      ],
      stomp: [[0.865, 0.5344, 0.9788, 0.6746]], // defeated
    },
  },
  {
    id: 'rotor', file: 'zach_rotor_drone.jpeg', h: 16,
    frames: {
      walk: [
        [0.0268, 0.4352, 0.1291, 0.5847], [0.1622, 0.4266, 0.2511, 0.5807],
        [0.2723, 0.4339, 0.3705, 0.5847], [0.391, 0.4332, 0.49, 0.5847],
        [0.5089, 0.4332, 0.6075, 0.5847],
      ],
      stomp: [[0.8568, 0.4577, 0.9747, 0.5919]], // downed
    },
  },
  {
    id: 'netgunner', file: 'net_gunner_zachbot.jpeg', h: 18,
    frames: {
      walk: [ // patrol cycle: idle aim → stride → mid-hop → point
        [0.0342, 0.6878, 0.1302, 0.957], [0.2634, 0.7024, 0.3925, 0.955],
        [0.4077, 0.6402, 0.5041, 0.9153], [0.7307, 0.7024, 0.8385, 0.957],
      ],
      attack: [ // firing poses — interleaved with walk so dives flicker
        [0.1477, 0.6958, 0.2615, 0.957], [0.5167, 0.7335, 0.6101, 0.957],
        [0.625, 0.662, 0.7292, 0.957],
      ],
      stomp: [[0.8382, 0.8757, 0.9825, 0.9815]], // downed wreck
    },
  },
  {
    id: 'vine', file: 'snap_trap_vine.jpeg', h: 15,
    frames: {
      // half-open → wide → wider → mid-retract → closed, all sharing the
      // ground-line baseline (y1 = 0.7533) so they sit flush in the tile
      snap: [
        [0.1648, 0.4841, 0.2693, 0.7533], [0.2902, 0.3704, 0.4111, 0.7533],
        [0.4271, 0.3042, 0.5565, 0.7533], [0.5692, 0.4127, 0.7013, 0.7533],
        [0.7147, 0.4921, 0.8263, 0.7533],
      ],
    },
  },
];

// Chroma-key a sheet and slice its measured rects into tight canvases.
function buildSheet(bitmap, def) {
  const W = bitmap.width, H = bitmap.height;
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const cx = cv.getContext('2d', { willReadFrequently: true });
  cx.drawImage(bitmap, 0, 0);
  const im = cx.getImageData(0, 0, W, H);
  keyOutGreen(W, H, im.data);
  cx.putImageData(im, 0, 0); // keyed source to slice from

  let maxH = 1;
  for (const key in def.frames)
    for (const r of def.frames[key]) maxH = Math.max(maxH, (r[3] - r[1]) * H);
  const k = def.h / maxH; // one uniform scale per sheet

  const cut = (r) => {
    const x = Math.round(r[0] * W), y = Math.round(r[1] * H);
    const w = Math.max(1, Math.round((r[2] - r[0]) * W));
    const h = Math.max(1, Math.round((r[3] - r[1]) * H));
    const out = document.createElement('canvas');
    out.width = Math.max(1, Math.round(w * k));
    out.height = Math.max(1, Math.round(h * k));
    const oc = out.getContext('2d');
    oc.imageSmoothingEnabled = true;
    oc.imageSmoothingQuality = 'high';
    oc.drawImage(cv, x, y, w, h, 0, 0, out.width, out.height);
    return out;
  };

  const sets = {};
  for (const key in def.frames) sets[key] = def.frames[key].map(cut);
  return sets;
}

// Lock gates are tile-locked: bottom-align the vine frames in 16×16 tiles so
// the plant sits in its "pipe" whatever pose shows (snapping = closed).
function tileBottomAligned(frame) {
  const cv = document.createElement('canvas');
  cv.width = 16; cv.height = 16;
  const cx = cv.getContext('2d');
  cx.imageSmoothingEnabled = true;
  cx.imageSmoothingQuality = 'high';
  cx.drawImage(frame, Math.round((16 - frame.width) / 2), 16 - frame.height);
  return cv;
}

// Savanna panels in the archive's shuffled deterministic order A→C→B→D,
// loaded as a set; Game.drawSkinBackground draws ONE panel per level
// (rotated by world+level), so panel edges never meet on screen.
const PANEL_ORDER = ['savanna_a.jpeg', 'savanna_c.jpeg', 'savanna_b.jpeg', 'savanna_d.jpeg'];

// Horizon rows (fraction of panel height) measured programmatically over the
// 1344×756 sheets — the first saturated savanna-yellow pixel per column,
// median across columns (the mountain-base line). They differ a lot (A ≈
// half sky, B ≈ two thirds), so Game.drawSkinBackground places each panel's
// measured horizon on one common screen line for consistent framing.
// Fractional ⇒ resolution-safe.
const PANEL_HORIZONS = [376 / 756, 424 / 756, 472 / 756, 450 / 756]; // a, c, b, d

// Chroma-keys the Zachbot sheets and swaps them into app.sprites, then loads
// the savanna panels into app.skins.savanna. Missing files are warned about
// and skipped — the caller's game keeps its procedural art.
export async function loadKrattsSkin(app) {
  const built = {};
  for (const def of ENEMY_SHEETS) {
    try {
      const bmp = await loadSheet(def.file);
      built[def.id] = buildSheet(bmp, def);
      if (bmp.close) bmp.close();
    } catch (e) {
      console.warn('kratts skin: sheet skipped:', e);
    }
  }

  const S = app.sprites;
  const w = built.walker, p = built.porcupine, r = built.rotor,
    n = built.netgunner, v = built.vine;

  if (w) { S.blob = w.walk; S.blob.skin = true; S.blob.dead = w.stomp[0]; }
  if (p) { S.snail = p.walk; S.snail.skin = true; S.snail.dead = p.stomp[0]; S.snail.faceRight = true; }
  if (r) {
    S.wisp = r.walk; S.wisp.skin = true; S.wisp.dead = r.stomp[0];
    S.drone = r.walk; S.drone.skin = true; S.drone.dead = r.stomp[0];
  }
  if (n) {
    // interleave walk + fire poses: the daemon's fast dive cycle reads as
    // aiming-and-throwing instead of a plain march
    S.daemon = [n.walk[0], n.attack[0], n.walk[1], n.attack[1],
      n.walk[2], n.attack[2], n.walk[3]];
    S.daemon.skin = true;
    S.daemon.dead = n.stomp[0];
  }
  if (v) {
    S.lockClosed = tileBottomAligned(v.snap[2]); // widest snap
    S.lockOpen = tileBottomAligned(v.snap[1]);   // half-open, drawn faded
  }

  app.skins = app.skins || {};
  const panels = [];
  for (const f of PANEL_ORDER) {
    try { panels.push(await loadSheet(f)); }
    catch (e) { console.warn('kratts skin: panel skipped:', e); }
  }
  if (panels.length === PANEL_ORDER.length) {
    app.skins.savanna = panels;
    app.skins.savannaHorizons = PANEL_HORIZONS;
  }

  return { enemies: !!(w && p && r && n && v), panels: panels.length === PANEL_ORDER.length };
}