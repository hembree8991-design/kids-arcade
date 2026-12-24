// Tabularis Run — shared constants

export const TILE = 16;
export const VIEW_W = 480;
export const VIEW_H = 270;

export const GRAVITY = 0.32;
export const MAX_FALL = 7;

export const PLAYER = {
  W: 11, H: 13,
  ACCEL: 0.22, AIR_ACCEL: 0.14,
  MAX_WALK: 1.7, MAX_INDEX: 2.45, MAX_CHEETAH: 2.9,
  FRICTION: 0.8,
  JUMP_V: -6.7, JUMP_V_INDEX: -7.1, JUMP_V_FROG: -8.0,
  JUMP_CUT: 0.45,
  CLIMB_SPD: 1.4,
  COYOTE: 6, JBUF: 7,
  STOMP_BOUNCE: -4.2,
  INVULN: 100,
  // creature powers (pure buffs; never absorbed by the damage chain)
  GLIDE_FALL: 1.6,        // owl: max fall speed while holding jump mid-air
  FLUTTER_VY: -3.0,       // hummingbird: per-tap mid-air boost
  FLUTTER_MAX: 5,         // ... capped per airtime, resets on landing
  WALL_JUMP_V: -6.0,      // squirrel: off-wall jump
  WALL_JUMP_VX: 2.6,      // ... and the sideways kick
  DIVE_VY: 9,             // eagle: dive-bomb speed (faster than MAX_FALL)
  CHARGE_SPD: 3.4,        // rhino: ground charge speed (smashes bricks)
  ROAR_CD: 210,           // lion: frames between roars
  ROAR_R: 46,             // lion: roar radius (px)
  STOMP_WAVE_R: 42,       // elephant: shockwave radius after a stomp (px)
};

// The 12 creature powers. Universal buff pickups spawned from bump blocks;
// held until the level ends (carried through the flag like Index/MCP/Scale),
// lost on death. A block letter per creature, all distinct from every tile
// and enemy letter already in use.
export const CREATURES = {
  cheetah:     { block: 'C', name: 'CHEETAH',     color: '#f59e0b', text: 'CHEETAH! turbo sprint' },
  owl:         { block: 'O', name: 'OWL',         color: '#a78bfa', text: 'OWL! hold JUMP while falling to glide' },
  kangaroo:    { block: 'J', name: 'KANGAROO',    color: '#fb923c', text: 'KANGAROO! JUMP again mid-air' },
  frog:        { block: 'Q', name: 'FROG',        color: '#34d399', text: 'FROG! super leap' },
  hummingbird: { block: 'Y', name: 'HUMMINGBIRD', color: '#22d3ee', text: 'HUMMINGBIRD! tap JUMP mid-air to flutter' },
  squirrel:    { block: 'L', name: 'SQUIRREL',    color: '#d97706', text: 'SQUIRREL! JUMP off walls' },
  rhino:       { block: 'Z', name: 'RHINO',       color: '#94a3b8', text: 'RHINO! hold DOWN + dir to charge, smash bricks' },
  turtle:      { block: 'U', name: 'TURTLE',      color: '#10b981', text: 'TURTLE! hold DOWN while running to shell-slide' },
  eagle:       { block: 'E', name: 'EAGLE',       color: '#e2e8f0', text: 'EAGLE! press DOWN mid-air to dive-bomb' },
  elephant:    { block: 'N', name: 'ELEPHANT',    color: '#64748b', text: 'ELEPHANT! stomps shockwave nearby foes' },
  lion:        { block: 'G', name: 'LION',        color: '#fbbf24', text: 'LION! FIRE (no MCP) lets out a ROAR' },
  chameleon:   { block: 'V', name: 'CHAMELEON',   color: '#4ade80', text: 'CHAMELEON! enemies ignore you' },
};

export const URLS = {
  site: 'https://tabularis.dev',
  game: 'https://game.tabularis.dev',
  github: 'https://github.com/TabularisDB/tabularis',
  download: 'https://tabularis.dev/download',
};

export const PAL = {
  bg: '#08090a',
  panel: '#111214',
  border: '#1f2937',
  text: '#d1d5db',
  muted: '#9ca3af',
  bright: '#ffffff',
  blue: '#3b82f6',
  cyan: '#22d3ee',
  teal: '#0de7d2',
  violet: '#a78bfa',
  green: '#10b981',
  amber: '#f59e0b',
  red: '#ef4444',
};

export const WORLDS = [
  {
    id: 'sqlite', name: 'SQLITE', sub: 'the embedded plains',
    accent: '#22d3ee', ground: '#101820', groundTop: '#22d3ee',
    sky: ['#08090a', '#0a1018'],
    boss: { name: 'TABLE LOCK', hp: 3, color: 'amber' },
  },
  {
    id: 'mysql', name: 'MYSQL', sub: 'the dolphin depths',
    accent: '#f59e0b', ground: '#1a1410', groundTop: '#f59e0b',
    sky: ['#08090a', '#120e08'],
    boss: { name: 'REPLICATION LAG', hp: 4, color: 'violet' },
  },
  {
    id: 'postgresql', name: 'POSTGRESQL', sub: 'the elephant spires',
    accent: '#3b82f6', ground: '#0e1426', groundTop: '#3b82f6',
    sky: ['#08090a', '#0a0c1a'],
    boss: { name: 'THE DEADLOCK', hp: 5, color: 'red' },
  },
];

// Tiles that block movement ('?'/'I'/'M'/'R' must be solid or head-bumps never fire;
// likewise the 12 creature block letters C/O/J/Q/Y/L/Z/U/E/N/G/V)
export const SOLID = new Set(['#', 'B', 'b', '|', 'T', '?', 'I', 'M', 'R',
  'C', 'O', 'J', 'Q', 'Y', 'L', 'Z', 'U', 'E', 'N', 'G', 'V']);
// One-way platform
export const ONEWAY = '=';
// Climbable data cables: not solid, but hold Up/Down to ride them vertically
export const CLIMB = new Set(['H']);

export const SAVE_KEY = 'tabularis-run-v1';
