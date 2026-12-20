'use strict';
// Seeded randomness, the island, and grid geometry.
const { GRID } = require('./rules');

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hash(...parts) {
  let h = 2166136261 >>> 0;
  for (const p of parts) {
    const s = String(p);
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    h ^= 0x7c; h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}
const rngFor = (...parts) => mulberry32(hash(...parts));
const pick = (rng, arr) => arr[Math.floor(rng() * arr.length)];
const randInt = (rng, lo, hi) => lo + Math.floor(rng() * (hi - lo + 1));

const { W, H } = GRID;
const idx = (x, y) => y * W + x;
const xy = (i) => [i % W, Math.floor(i / W)];
const inGrid = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
const euclid = (a, b) => { const [ax, ay] = xy(a); const [bx, by] = xy(b); return Math.hypot(ax - bx, ay - by); };
const cheb = (a, b) => { const [ax, ay] = xy(a); const [bx, by] = xy(b); return Math.max(Math.abs(ax - bx), Math.abs(ay - by)); };
const manh = (a, b) => { const [ax, ay] = xy(a); const [bx, by] = xy(b); return Math.abs(ax - bx) + Math.abs(ay - by); };
function neighbors4(i) {
  const [x, y] = xy(i); const out = [];
  if (x > 0) out.push(i - 1); if (x < W - 1) out.push(i + 1);
  if (y > 0) out.push(i - W); if (y < H - 1) out.push(i + W);
  return out;
}

// Terrain: W water, o open, f forest, r rock. The dock is on the south coast.
function makeIsland(seed) {
  const rng = rngFor('island', seed);
  const t = new Array(W * H).fill('o');
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const edge = Math.min(x, y, W - 1 - x, H - 1 - y);
    if (edge === 0) t[idx(x, y)] = 'W';
    else if (edge === 1 && rng() < 0.3) t[idx(x, y)] = 'W';
  }
  const blob = (kind, n, rMin, rMax) => {
    for (let k = 0; k < n; k++) {
      const cx = randInt(rng, 2, W - 3), cy = randInt(rng, 2, H - 4), r = rMin + rng() * (rMax - rMin);
      for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
        const i = idx(x, y);
        if (t[i] === 'W' && kind !== 'W') continue;
        if (Math.hypot(x - cx, (y - cy) * 1.2) <= r + (rng() - 0.5) * 0.8) t[i] = kind;
      }
    }
  };
  blob('f', randInt(rng, 3, 4), 1.5, 2.8);
  blob('r', randInt(rng, 1, 2), 1.0, 2.0);
  blob('W', randInt(rng, 0, 1), 0.8, 1.6);
  // dock: south coast, middle third
  const dockX = randInt(rng, 7, 12);
  const dock = idx(dockX, H - 2);
  t[dock] = 'o'; t[idx(dockX, H - 3)] = t[idx(dockX, H - 3)] === 'W' ? 'o' : t[idx(dockX, H - 3)];
  // keep only land connected to the dock
  const seen = new Uint8Array(W * H); const q = [dock]; seen[dock] = 1;
  while (q.length) { const c = q.pop(); for (const n of neighbors4(c)) if (!seen[n] && t[n] !== 'W') { seen[n] = 1; q.push(n); } }
  for (let i = 0; i < W * H; i++) if (!seen[i]) t[i] = 'W';
  return { seed, terrain: t, dock };
}

module.exports = { mulberry32, hash, rngFor, pick, randInt, W, H, idx, xy, inGrid, euclid, cheb, manh, neighbors4, makeIsland };
