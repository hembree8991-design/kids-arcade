// gen-levels.js — one-time generator for levels/*.json (ASCII grid format)
// Legend: G ground, # breakable crate, ? supply crate, P warp/tree, F flag, . sky, B beacon
// Enemies (Mario-archetype Zachbot roster):
//   E zachbot_walker (patrol)   e spiked_porcupine_bot (patrol)
//   V snap_trap_vine (planted)  D zach_rotor_drone (flyer — place in open air)
//   T zachbot_turret (stationary) N net_gunner_zachbot (patrol)
const fs = require('fs');

const WIDTH = 100;
const HEIGHT = 10;

function blank() { return Array.from({ length: HEIGHT }, () => Array(WIDTH).fill('.')); }

function ground(g, x0, x1, top = 8) { for (let x = x0; x <= x1; x++) { g[top][x] = 'G'; g[top + 1][x] = 'G'; } }
function plat(g, x0, x1, y, ch = 'G') { for (let x = x0; x <= x1; x++) g[y][x] = ch; }
function put(g, x, y, ch) { g[y][x] = ch; }

// ---------- Level 1: Savanna 1-1 ----------
function level1() {
  const g = blank();
  ground(g, 0, 18); ground(g, 22, 40); ground(g, 44, 62); ground(g, 66, 99);
  // pits at 19-21, 41-43, 63-65
  plat(g, 12, 15, 5); plat(g, 30, 33, 5); plat(g, 52, 55, 4); plat(g, 78, 82, 5);
  // crates
  put(g, 25, 7, '#'); put(g, 26, 7, '#'); put(g, 25, 6, '?');
  put(g, 58, 7, '#'); put(g, 70, 7, '#'); put(g, 71, 7, '#'); put(g, 70, 6, '?');
  // warp tree mid-level
  put(g, 47, 7, 'P');
  // beacon (midpoint checkpoint)
  put(g, 50, 7, 'B');
  // enemies: walker + porcupine on the flats, snap-trap vine mid-level,
  // turret guarding the second pit, rotor drone hovering over the last stretch
  put(g, 35, 7, 'E'); put(g, 55, 7, 'e'); put(g, 75, 7, 'V');
  put(g, 45, 7, 'T'); put(g, 90, 6, 'D');
  // goal flag
  put(g, 96, 7, 'F');
  return g.map(r => r.join(''));
}

// ---------- Level 2: Canopy Caverns 1-2 ----------
function level2() {
  const g = blank();
  ground(g, 0, 14); ground(g, 18, 30); ground(g, 34, 48); ground(g, 52, 70); ground(g, 74, 99);
  // vertical cave feel: staggered platforms
  plat(g, 8, 11, 5); plat(g, 20, 23, 5); plat(g, 25, 28, 3);
  plat(g, 36, 39, 6); plat(g, 41, 44, 4); plat(g, 46, 48, 2);
  plat(g, 54, 57, 5); plat(g, 60, 63, 3); plat(g, 66, 69, 5);
  plat(g, 78, 81, 6); plat(g, 84, 88, 4);
  // crates & supplies
  put(g, 21, 7, '#'); put(g, 22, 7, '?'); put(g, 37, 7, '#'); put(g, 61, 2, '?'); put(g, 85, 3, '#'); put(g, 86, 3, '#');
  // warp tree + beacon
  put(g, 31, 7, 'P'); put(g, 40, 5, 'B');
  // enemies: mixed roster — vine on the high ledge, drone over the middle flats
  put(g, 27, 7, 'E'); put(g, 45, 7, 'e'); put(g, 43, 3, 'V'); put(g, 65, 5, 'D'); put(g, 92, 7, 'N');
  // goal
  put(g, 97, 7, 'F');
  return g.map(r => r.join(''));
}

// ---------- Level 3: Zach Sky Fortress (boss arena) ----------
function level3() {
  const g = blank();
  // Entry corridor then boss arena
  ground(g, 0, 20);
  ground(g, 24, 99);
  plat(g, 26, 30, 6); plat(g, 34, 38, 6); plat(g, 42, 46, 6); // fortress climb platforms (hard mode)
  plat(g, 50, 54, 4); plat(g, 60, 64, 4); plat(g, 70, 74, 4);
  // supplies before the boss
  put(g, 15, 7, '?'); put(g, 16, 7, '#');
  // beacon before arena
  put(g, 22, 7, 'B');
  // enemies / boss approach: drones over the climb, turret + net-gunner guarding the deck
  put(g, 55, 3, 'D');
  put(g, 65, 7, 'N');
  put(g, 80, 3, 'D');
  put(g, 88, 7, 'T');
  // final switch (goal)
  put(g, 95, 7, 'F');
  return g.map(r => r.join(''));
}

const levels = [
  {
    id: 'level-1', name: 'Savanna 1-1', world: 'kratts', theme: 'savanna',
    tile: 40, spawn: { x: 2, y: 7 },
    hint: 'Golden skies, bouncy baobabs — and Zachbots in the grass!',
    rows: level1(),
  },
  {
    id: 'level-2', name: 'Canopy Caverns 1-2', world: 'kratts', theme: 'caverns',
    tile: 40, spawn: { x: 2, y: 7 },
    hint: 'Climb the glowing roots — watch out for spore vents!',
    rows: level2(),
  },
  {
    id: 'level-3', name: 'Zach Sky Fortress', world: 'kratts', theme: 'fortress', boss: true,
    tile: 40, spawn: { x: 2, y: 7 },
    hint: 'Hit the OFF Switch to shut down Zach Varmitech!',
    rows: level3(),
  },
];

for (const lvl of levels) {
  const out = { ...lvl, width: WIDTH, height: HEIGHT, legend: { G: 'ground', '#': 'breakable crate', '?': 'supply crate', P: 'warp tree', E: 'zachbot walker', e: 'spiked porcupine-bot', V: 'snap-trap vine', D: 'rotor drone', T: 'zachbot turret', N: 'net-gunner zachbot', B: 'Aviva beacon', F: 'goal / OFF switch', '.': 'sky' } };
  fs.writeFileSync(`${__dirname}/../levels/${lvl.id}.json`, JSON.stringify(out, null, 2));
  console.log(`wrote levels/${lvl.id}.json (${WIDTH}x${HEIGHT})`);
}
