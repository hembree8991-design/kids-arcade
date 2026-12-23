// Kid character sheets: cartoon sprite sheets on a green screen (one per
// kid). The green is keyed out at runtime — flood fill from the image border
// so greens printed ON a character (Lucas's dinos) survive — then each sheet
// is sliced into a 6×2 pose grid, every pose is cropped to its bounding box
// and normalized to a bottom-anchored canvas so characters render
// feet-on-the-floor. No build step, no image tooling: drop a sheet in
// public/added_assets/, add it to SHEETS, done.
//
// Sheet layout (all current sheets follow it):
//   row 0: 6-frame run cycle
//   row 1: idle · jump · jump-alt · fall · fall-alt · crouch/sad

const SHEETS = [
  { id: 'lucas', name: 'LUCAS', tag: 'creature power unlocked!', file: 'lucas.jpeg' },
  { id: 'rowan', name: 'ROWAN', tag: 'braids in the wind', file: 'rowan.jpeg' },
  { id: 'rhea', name: 'RHEA', tag: 'tornado mode engaged', file: 'rhea.jpeg' },
];

const COLS = 6, ROWS = 2;
const FRAME_H = 64;          // normalized frame height ("source" resolution)
export const KID_ART_H = 21; // in-world display height in px; sets derive k

// [row, col, key] — the six 'run' entries keep sheet order
const POSE_MAP = [
  [0, 0, 'run'], [0, 1, 'run'], [0, 2, 'run'], [0, 3, 'run'], [0, 4, 'run'], [0, 5, 'run'],
  [1, 0, 'idle'], [1, 1, 'jump'], [1, 3, 'fall'], [1, 5, 'sad'],
];

// Works from a raw static server (public/added_assets/…) and from Vite
// (public/ contents are served at the root), whichever the page is under.
// Absolute paths first so the sheet is found from any page depth (test/
// harnesses too), then the relative variants as a file://-style fallback.
async function loadSheet(file) {
  for (const url of [`/added_assets/${file}`, `/public/added_assets/${file}`,
    `added_assets/${file}`, `public/added_assets/${file}`]) {
    try {
      const res = await fetch(url);
      if (res.ok) return await createImageBitmap(await res.blob());
    } catch { /* try the other location */ }
  }
  throw new Error(`character sheet not found: ${file}`);
}

const isScreenGreen = (r, g, b) => g > 60 && g - Math.max(r, b) > 40;
// Strict test: only unmistakable screen green. Muted printed greens on
// clothing never qualify, so enclosed pockets can be cleared safely.
const isPureGreen = (r, g, b) => g > 140 && g - Math.max(r, b) > 90;

// Mark backdrop pixels: flood fill from the border through screen-green
// (interior character greens are untouched), then clear any leftover pure
// green (pockets enclosed between limbs). Finally kill the green fringe on
// the silhouette edge by pulling the green channel down to max(r, b).
// Exported so enemyskin.js (Zachbot sheets) shares the exact same keying.
export function keyOutGreen(W, H, d) {
  const bg = new Uint8Array(W * H);
  const stack = [];
  const at = (p) => { const i = p * 4; return isScreenGreen(d[i], d[i + 1], d[i + 2]); };
  const seed = (p) => { if (!bg[p] && at(p)) { bg[p] = 1; stack.push(p); } };
  for (let x = 0; x < W; x++) { seed(x); seed((H - 1) * W + x); }
  for (let y = 0; y < H; y++) { seed(y * W); seed(y * W + W - 1); }
  while (stack.length) {
    const p = stack.pop();
    const x = p % W;
    if (x > 0 && !bg[p - 1] && at(p - 1)) { bg[p - 1] = 1; stack.push(p - 1); }
    if (x < W - 1 && !bg[p + 1] && at(p + 1)) { bg[p + 1] = 1; stack.push(p + 1); }
    if (p >= W && !bg[p - W] && at(p - W)) { bg[p - W] = 1; stack.push(p - W); }
    if (p < W * (H - 1) && !bg[p + W] && at(p + W)) { bg[p + W] = 1; stack.push(p + W); }
  }
  for (let p = 0; p < W * H; p++) {
    if (bg[p]) continue;
    const i = p * 4;
    if (isPureGreen(d[i], d[i + 1], d[i + 2])) { bg[p] = 1; continue; }
    // edge spill cleanup: silhouette pixels touching backdrop
    const x = p % W;
    const edge = (x > 0 && bg[p - 1]) || (x < W - 1 && bg[p + 1]) ||
      (p >= W && bg[p - W]) || (p < W * (H - 1) && bg[p + W]);
    if (edge) {
      const r = d[i], g = d[i + 1], b = d[i + 2];
      const mx = Math.max(r, b);
      if (g > mx) d[i + 1] = mx;
    }
  }
  for (let p = 0; p < W * H; p++) if (bg[p]) d[p * 4 + 3] = 0;
  return bg;
}

// Characters never touch each other but do lean across grid lines, so a raw
// per-cell pixel scan drags in neighbor fragments. Label connected components
// of keyed-out art instead and give each one to the nearest cell center.
// Returns one merged bbox per cell (index: row * COLS + col), or null.
function cellBoxes(d, bg, W, cw, ch) {
  const H = d.length / 4 / W;
  const seen = new Uint8Array(W * H);
  const stack = new Int32Array(W * H);
  const boxes = Array.from({ length: ROWS * COLS }, () => null);
  for (let p = 0; p < W * H; p++) {
    if (seen[p] || bg[p]) continue;
    let sp = 0; stack[sp++] = p; seen[p] = 1;
    let x0 = W, y0 = H, x1 = -1, y1 = -1, cnt = 0;
    while (sp > 0) {
      const q = stack[--sp];
      const qx = q % W, qy = (q / W) | 0;
      if (qx < x0) x0 = qx;
      if (qx > x1) x1 = qx;
      if (qy < y0) y0 = qy;
      if (qy > y1) y1 = qy;
      cnt++;
      if (qx > 0 && !seen[q - 1] && !bg[q - 1]) { seen[q - 1] = 1; stack[sp++] = q - 1; }
      if (qx < W - 1 && !seen[q + 1] && !bg[q + 1]) { seen[q + 1] = 1; stack[sp++] = q + 1; }
      if (qy > 0 && !seen[q - W] && !bg[q - W]) { seen[q - W] = 1; stack[sp++] = q - W; }
      if (qy < H - 1 && !seen[q + W] && !bg[q + W]) { seen[q + W] = 1; stack[sp++] = q + W; }
    }
    if (cnt < 60) continue; // JPEG-noise speck, not a pose
    const mcx = (x0 + x1) / 2, mcy = (y0 + y1) / 2;
    let best = -1, bestD = Infinity;
    for (let row = 0; row < ROWS; row++) {
      for (let col = 0; col < COLS; col++) {
        const dx = mcx - (col + 0.5) * cw, dy = mcy - (row + 0.5) * ch;
        const dist = dx * dx + dy * dy;
        if (dist < bestD) { bestD = dist; best = row * COLS + col; }
      }
    }
    const b = boxes[best];
    if (!b) boxes[best] = { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
    else { // merge: a pose split into pieces (e.g. detached glow)
      const nx = Math.min(b.x, x0), ny = Math.min(b.y, y0);
      boxes[best] = {
        x: nx, y: ny,
        w: Math.max(b.x + b.w, x1 + 1) - nx,
        h: Math.max(b.y + b.h, y1 + 1) - ny,
      };
    }
  }
  return boxes;
}

function buildPoses(bitmap) {
  const W = bitmap.width, H = bitmap.height;
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const cx = cv.getContext('2d', { willReadFrequently: true });
  cx.drawImage(bitmap, 0, 0);
  const im = cx.getImageData(0, 0, W, H);
  const cw = Math.floor(W / COLS), ch = Math.floor(H / ROWS);
  const bg = keyOutGreen(W, H, im.data);
  cx.putImageData(im, 0, 0); // keyed source to slice from

  const boxes = cellBoxes(im.data, bg, W, cw, ch);
  // One uniform scale for the whole sheet (tallest pose wins) so body size
  // stays consistent between poses — arms-up jumps just render taller.
  const maxH = Math.max(...boxes.filter(Boolean).map((b) => b.h));
  const k = FRAME_H / maxH;

  const set = { k: KID_ART_H / FRAME_H };
  const run = [];
  for (const [row, col, key] of POSE_MAP) {
    const b = boxes[row * COLS + col];
    if (!b) continue;
    const out = document.createElement('canvas');
    out.width = Math.max(1, Math.round(b.w * k));
    out.height = Math.max(1, Math.round(b.h * k));
    const oc = out.getContext('2d');
    oc.imageSmoothingEnabled = true;
    oc.imageSmoothingQuality = 'high';
    oc.drawImage(cv, b.x, b.y, b.w, b.h, 0, 0, out.width, out.height);
    if (key === 'run') run.push(out);
    else set[key] = out;
  }
  set.run = run;
  // legacy aliases so share card / menus work with either sprite family
  set.run1 = run[0];
  set.run2 = run[Math.min(3, run.length - 1)];
  return set;
}

// Chroma-keys every sheet and registers the pose sets on sprites.players.
// Returns the character defs; the caller appends them to CHARACTERS.
export async function loadKidCharacters(app) {
  const defs = [];
  for (const def of SHEETS) {
    const bmp = await loadSheet(def.file);
    app.sprites.players[def.id] = buildPoses(bmp);
    if (bmp.close) bmp.close();
    defs.push(def);
  }
  return defs;
}