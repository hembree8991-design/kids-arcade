// Animal suits: grabbing a creature power recolors the character into that
// animal — "just colors and textures". Every existing pose (kid photo sheets
// and 16×16 pixel heroes alike) is recolored with the creature color while
// keeping its shading, then stamped with a small per-creature texture clipped
// to the silhouette. No new art, no build step: variants are generated with
// canvas compositing the first time a suit is worn and cached on the base
// pose set (`set.suits[creatureId]`), so character switches keep their own.

import { CREATURES } from './constants.js';

// which texture each creature wears (all patterns drawn in a dark shade of
// the creature color, clipped by the caller)
const PATTERN = {
  cheetah: 'spots',
  owl: 'feathers',
  kangaroo: 'speckle',
  frog: 'spots',
  hummingbird: 'feathers',
  squirrel: 'speckle',
  rhino: 'plates',
  turtle: 'scales',
  eagle: 'feathers',
  elephant: 'plates',
  lion: 'spots',
  chameleon: 'scales',
};

const hexRGB = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const shade = (hex, f) =>
  'rgb(' + hexRGB(hex).map(v => Math.round(v * f)).join(',') + ')';

// deterministic pseudo-random so a suit always looks the same
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------- patterns ---
// u = pattern cell size; all of them tile the whole pose, the caller clips
// to the silhouette with 'source-atop'.
const PATTERNS = {
  spots(ctx, w, h, u, rnd) {
    for (let y = u * 0.6; y < h; y += u) {
      for (let x = u * 0.6; x < w; x += u) {
        ctx.beginPath();
        ctx.arc(x + (rnd() - 0.5) * u * 0.7, y + (rnd() - 0.5) * u * 0.7,
          u * (0.2 + rnd() * 0.14), 0, Math.PI * 2);
        ctx.fill();
      }
    }
  },
  feathers(ctx, w, h, u) {
    ctx.lineWidth = Math.max(1, u * 0.16);
    let row = 0;
    for (let y = u * 0.4; y < h + u; y += u * 0.8, row++) {
      const off = row % 2 ? u * 0.5 : 0;
      for (let x = off - u; x < w + u; x += u) {
        ctx.beginPath();
        ctx.arc(x, y, u * 0.42, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
      }
    }
  },
  plates(ctx, w, h, u) {
    // heavy horizontal skin seams (rhino / elephant hide)
    ctx.lineWidth = Math.max(1, u * 0.18);
    for (let y = u; y < h; y += u) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.quadraticCurveTo(w / 2, y + u * 0.22, w, y);
      ctx.stroke();
    }
  },
  scales(ctx, w, h, u) {
    // offset rings of little scales (turtle shell / chameleon skin)
    ctx.lineWidth = Math.max(1, u * 0.14);
    let row = 0;
    for (let y = 0; y < h + u; y += u * 0.72, row++) {
      const off = row % 2 ? u * 0.5 : 0;
      for (let x = off - u; x < w + u; x += u) {
        ctx.beginPath();
        ctx.arc(x, y, u * 0.42, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  },
  speckle(ctx, w, h, u, rnd) {
    // fine fur speckle
    const s = Math.max(1, u * 0.2);
    for (let y = 0; y < h; y += u * 0.6) {
      for (let x = 0; x < w; x += u * 0.6) {
        if (rnd() < 0.55) ctx.fillRect(x + rnd() * u * 0.4, y + rnd() * u * 0.4, s, s);
      }
    }
  },
};

// ------------------------------------------------------------------- suits ---
// Recolor one pose canvas: 'color' blend keeps luminance (shading, faces) and
// takes the creature's hue, 'destination-in' restores the original alpha
// mask (blend modes paint transparent areas), then a bit of the original is
// blended back so it reads as a costume, and finally the texture is stamped
// through 'source-atop' (clipped to the silhouette).
function tintPose(img, color, pattern, dark, kid) {
  const w = img.width, h = img.height;
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d');
  ctx.drawImage(img, 0, 0);
  ctx.globalCompositeOperation = 'color';
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = 'destination-in';
  ctx.drawImage(img, 0, 0);
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 0.22; // hint of the original colors stays visible
  ctx.drawImage(img, 0, 0);
  ctx.globalAlpha = 0.3;
  ctx.globalCompositeOperation = 'source-atop';
  ctx.fillStyle = dark;
  ctx.strokeStyle = dark;
  const u = kid ? h / 6 : h / 4; // chunky on 64px sheets, fine on 16px heroes
  PATTERNS[pattern](ctx, w, h, u, rng(w * 73856093 ^ h * 19349663));
  return cv;
}

// Build a full suit variant of a pose set, preserving its shape (kid sets
// carry k + a run[] cycle; pixel heroes carry run1/run2 and no fall/sad).
export function makeSuitSet(base, creatureId) {
  const c = CREATURES[creatureId];
  const pattern = PATTERNS[PATTERN[creatureId]];
  const dark = shade(c.color, 0.42);
  const kid = base.k !== undefined;
  const suit = (img) => tintPose(img, c.color, pattern, dark, kid);
  const out = {};
  for (const key of ['idle', 'jump', 'fall', 'sad', 'run1', 'run2']) {
    if (base[key]) out[key] = suit(base[key]);
  }
  if (Array.isArray(base.run)) out.run = base.run.map(suit);
  if (kid) out.k = base.k;
  return out;
}

// Cached lookup used by Player.draw — one variant per character × creature.
export function getSuit(base, creatureId) {
  if (!base.suits) base.suits = {};
  return base.suits[creatureId] || (base.suits[creatureId] = makeSuitSet(base, creatureId));
}