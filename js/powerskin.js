// Creature powers: one featured animal per level (roster order = level
// order). Each power's FX come from a green-screen strip sheet in
// public/added_assets/creature_power/<id>.jpeg — six frames in a horizontal
// row, keyed out at runtime with the same flood-fill chroma key as the kid
// sheets (charskin.js), then sliced into per-frame bounding boxes.
//
// Everything here is optional: a missing sheet (or an offline smoke bot)
// falls back to a procedural emblem, so gameplay never depends on the art.
//
// Playback model: on grab the 6-frame cycle plays once as a burst at the
// pickup spot, then keeps looping as a soft aura anchored to the player.

import { keyOutGreen } from './charskin.js';

// layer: 'behind' draws under the player, 'over' on top.
// anchor: where the aura sits — 'feet' (bottom-aligned), 'center',
// 'hands' (upper body), 'ground' (on the floor under the player).
export const CREATURES = [
  { id: 'cheetah', name: 'CHEETAH', file: 'cheetah.jpeg', color: '#f59e0b',
    layer: 'behind', anchor: 'feet', size: 26,
    hint: 'CHEETAH POWER — zoom!' },
  { id: 'falcon', name: 'FALCON', file: 'falcon.jpeg', color: '#38bdf8',
    layer: 'behind', anchor: 'center', size: 26,
    hint: 'FALCON POWER — hold JUMP to glide' },
  { id: 'rhino', name: 'RHINO', file: 'rhino.jpeg', color: '#94a3b8',
    layer: 'over', anchor: 'center', size: 24,
    hint: 'RHINO HIDE — absorbs one hit' },
  { id: 'treefrog', name: 'TREE FROG', file: null, color: '#34d399',
    layer: 'around', anchor: 'feet', size: 22,
    hint: 'TREE FROG POWER — double jump!' },
  { id: 'archerfish', name: 'ARCHERFISH', file: 'archerfish.jpeg', color: '#22d3ee',
    layer: 'over', anchor: 'hands', size: 20,
    hint: 'ARCHERFISH — press X for a water jet' },
  { id: 'spidermonkey', name: 'SPIDER MONKEY', file: 'spidermonkey.jpeg', color: '#c084fc',
    layer: 'around', anchor: 'center', size: 22,
    hint: 'SPIDER MONKEY — press X to air-dash' },
  { id: 'crocodile', name: 'CROCODILE', file: 'crocodile.jpeg', color: '#10b981',
    layer: 'over', anchor: 'ground', size: 24,
    hint: 'CROCODILE — ↓+X in the air: ground pound' },
  { id: 'eel', name: 'ELECTRIC EEL', file: 'eel.jpeg', color: '#fde047',
    layer: 'around', anchor: 'center', size: 24,
    hint: 'ELECTRIC EEL — stunning aura' },
  { id: 'kangaroo', name: 'KANGAROO', file: 'kangaroo.jpeg', color: '#fb923c',
    layer: 'behind', anchor: 'feet', size: 26,
    hint: 'KANGAROO — stomps bounce you higher' },
  { id: 'beaver', name: 'BEAVER', file: 'beaver.jpeg', color: '#d97706',
    layer: 'over', anchor: 'hands', size: 20,
    hint: 'BEAVER — ↓+X builds a log platform' },
  { id: 'lion', name: 'LION', file: 'lion.jpeg', color: '#fbbf24',
    layer: 'over', anchor: 'center', size: 26,
    hint: 'LION — press X to ROAR' },
  { id: 'mantis', name: 'MANTIS', file: 'mantis.jpeg', color: '#4ade80',
    layer: 'over', anchor: 'hands', size: 24,
    hint: 'MANTIS — press X to slash' },
];

export const POWERS = Object.fromEntries(CREATURES.map((c) => [c.id, c]));

const FRAMES = 6;
const FRAME_H = 96; // normalized "source" height for slicing

// Works from a raw static server and from Vite, whichever the page is under
// (same probe order as charskin.js).
async function loadStrip(file) {
  for (const url of [`added_assets/creature_power/${file}`, `public/added_assets/creature_power/${file}`]) {
    try {
      const res = await fetch(url);
      if (res.ok) return await createImageBitmap(await res.blob());
    } catch { /* try the other location */ }
  }
  throw new Error(`creature strip not found: ${file}`);
}

// Key out the green screen, then slice the strip into FRAMES equal columns
// and crop each to its bounding box at one uniform scale (tallest frame
// wins), so creature size stays consistent across the animation.
function sliceStrip(bitmap) {
  const W = bitmap.width, H = bitmap.height;
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const cx = cv.getContext('2d', { willReadFrequently: true });
  cx.drawImage(bitmap, 0, 0);
  const im = cx.getImageData(0, 0, W, H);
  const bg = keyOutGreen(W, H, im.data); // also zeroes alpha on backdrop
  cx.putImageData(im, 0, 0);

  const cw = Math.floor(W / FRAMES);
  let maxH = 1;
  const boxes = [];
  for (let f = 0; f < FRAMES; f++) {
    const x0 = f * cw;
    let bx0 = W, by0 = H, bx1 = -1, by1 = -1;
    for (let y = 0; y < H; y++) {
      for (let x = x0; x < x0 + cw; x++) {
        if (bg[y * W + x]) continue;
        if (x < bx0) bx0 = x;
        if (x > bx1) bx1 = x;
        if (y < by0) by0 = y;
        if (y > by1) by1 = y;
      }
    }
    if (bx1 < 0) { boxes.push(null); continue; } // empty frame (noise-only)
    boxes.push({ x: bx0, y: by0, w: bx1 - bx0 + 1, h: by1 - by0 + 1 });
    maxH = Math.max(maxH, by1 - by0 + 1);
  }
  const k = FRAME_H / maxH;
  const frames = [];
  for (const b of boxes) {
    if (!b) continue;
    const out = document.createElement('canvas');
    out.width = Math.max(1, Math.round(b.w * k));
    out.height = Math.max(1, Math.round(b.h * k));
    const oc = out.getContext('2d');
    oc.imageSmoothingEnabled = true;
    oc.imageSmoothingQuality = 'high';
    oc.drawImage(cv, b.x, b.y, b.w, b.h, 0, 0, out.width, out.height);
    frames.push(out);
  }
  return frames;
}

// Chroma-key every available strip into app.powerSkins[id] = { frames }.
// Missing sheets stay absent — drawPower* falls back to procedural emblems.
export async function loadCreaturePowers(app) {
  app.powerSkins = app.powerSkins || {};
  for (const def of CREATURES) {
    if (!def.file) continue;
    try {
      const bmp = await loadStrip(def.file);
      app.powerSkins[def.id] = { frames: sliceStrip(bmp) };
      if (bmp.close) bmp.close();
    } catch (e) {
      console.warn(`creature strip unavailable (${def.id}):`, e);
    }
  }
  return app.powerSkins;
}

// ------------------------------------------------------------- drawing ---

// Procedural emblem fallback: colored disc with the creature's initial.
function drawFallback(ctx, def, cx, cy, size, alpha) {
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.fillStyle = def.color;
  ctx.beginPath();
  ctx.arc(cx, cy, size / 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha *= 0.9;
  ctx.fillStyle = '#08090a';
  ctx.font = `bold ${Math.max(6, Math.round(size * 0.5))}px monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(def.id[0].toUpperCase(), cx, cy + 0.5);
  ctx.restore();
}

function auraCenter(def, p) {
  const cx = p.x + p.w / 2;
  switch (def.anchor) {
    case 'feet': return [cx, p.y + p.h];              // bottom-aligned
    case 'ground': return [cx, p.y + p.h];
    case 'hands': return [cx, p.y + 3];
    default: return [cx, p.y + p.h / 2];              // center
  }
}

// The looping aura behind/around/over the player while a power is held.
export function drawPowerAura(g, ctx, layer) {
  const p = g.player;
  const id = p && p.power;
  if (!id || p.dead) return;
  const def = POWERS[id];
  if (!def) return;
  if ((def.layer === 'behind') !== (layer === 'behind')) return;
  const skin = g.app.powerSkins?.[id];
  const [cx, cy] = auraCenter(def, p);
  const sway = def.layer === 'around' ? Math.sin(g.frame / 20) * 2 : 0;
  const alpha = def.layer === 'around' ? 0.5 : def.layer === 'behind' ? 0.4 : 0.8;
  if (skin?.frames?.length) {
    const img = skin.frames[Math.floor(g.frame / 7) % skin.frames.length];
    const s = def.size / FRAME_H;
    const w = img.width * s, h = img.height * s;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(img, Math.round(cx - w / 2 + sway), Math.round(cy - h),
      Math.round(w), Math.round(h));
    ctx.restore();
  } else {
    drawFallback(ctx, def, cx + sway, cy - def.size / 2, def.size, alpha);
  }
}

// Pickup badge: first frame (or the fallback emblem) at `size` px.
export function drawPowerIcon(g, ctx, id, x, y, size = 14) {
  const def = POWERS[id];
  if (!def) return;
  const skin = g.app.powerSkins?.[id];
  if (skin?.frames?.length) {
    const img = skin.frames[0];
    const s = size / FRAME_H;
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(img, Math.round(x + size / 2 - (img.width * s) / 2),
      Math.round(y + size / 2 - (img.height * s) / 2),
      Math.round(img.width * s), Math.round(img.height * s));
    ctx.restore();
  } else {
    drawFallback(ctx, def, x + size / 2, y + size / 2, size, 1);
  }
}

// One-shot grab burst: the 6-frame cycle plays once, larger, then fades.
// Lives on g.powerFx = { id, x, y, t }; ~36 frames long.
export function drawPowerBurst(g, ctx) {
  const fx = g.powerFx;
  if (!fx) return;
  const def = POWERS[fx.id];
  if (!def) return;
  const skin = g.app.powerSkins?.[fx.id];
  const size = 20 + Math.min(14, fx.t * 1.4);
  const alpha = fx.t < 24 ? 0.95 : Math.max(0, 0.95 * (1 - (fx.t - 24) / 12));
  if (skin?.frames?.length) {
    const img = skin.frames[Math.floor(fx.t / 4) % skin.frames.length];
    const s = size / FRAME_H;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(img, Math.round(fx.x - (img.width * s) / 2),
      Math.round(fx.y - img.height * s), Math.round(img.width * s), Math.round(img.height * s));
    ctx.restore();
  } else {
    drawFallback(ctx, def, fx.x, fx.y - size / 2, size, alpha);
  }
}
