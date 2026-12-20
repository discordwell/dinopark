// Island site terrain from a seed: one river, two ridges, four forest patches.
import { W, H, TERRAIN } from './rules.mjs';
import { rng, int } from './rng.mjs';

const { OPEN, FOREST, RIDGE, WATER } = TERRAIN;
export const idx = (x, y) => y * W + x;
export const xy = (i) => [i % W, Math.floor(i / W)];
export const inside = (x, y) => x >= 0 && y >= 0 && x < W && y < H;

export function makeMap(seed) {
  const r = rng(seed);
  const t = new Uint8Array(W * H).fill(OPEN);
  // The river enters from the north edge and leaves by the east or west edge,
  // so the south edge, where the visitor center sits, stays dry.
  let x = 7 + int(r, W - 14);
  let y = 0;
  const turnAt = 4 + int(r, 6);
  const dir = r() < 0.5 ? -1 : 1;
  while (y <= turnAt) {
    t[idx(x, y)] = WATER;
    y++;
    if (r() < 0.35) x = Math.max(1, Math.min(W - 2, x + (r() < 0.5 ? -1 : 1)));
    if (y <= turnAt) t[idx(x, y)] = WATER;
  }
  y = turnAt;
  while (x > 0 && x < W - 1) {
    x += dir;
    t[idx(x, y)] = WATER;
    if (r() < 0.25) {
      const ny = Math.max(1, Math.min(H - 6, y + (r() < 0.5 ? -1 : 1)));
      if (ny !== y) {
        y = ny;
        t[idx(x, y)] = WATER;
      }
    }
  }
  t[idx(x, y)] = WATER;
  // Ridges: short straight lines of high ground.
  for (let k = 0; k < 2; k++) {
    let rx = 2 + int(r, W - 4);
    let ry = 2 + int(r, H - 6);
    const horiz = r() < 0.5;
    const len = 5 + int(r, 4);
    for (let i = 0; i < len; i++) {
      if (inside(rx, ry) && t[idx(rx, ry)] !== WATER) t[idx(rx, ry)] = RIDGE;
      if (horiz) rx++;
      else ry++;
    }
  }
  // Forest blobs.
  for (let k = 0; k < 4; k++) {
    const cx = int(r, W);
    const cy = int(r, H - 3);
    const rad = 1.5 + r() * 1.5;
    for (let yy = Math.floor(cy - rad); yy <= cy + rad; yy++)
      for (let xx = Math.floor(cx - rad); xx <= cx + rad; xx++) {
        if (!inside(xx, yy)) continue;
        if ((xx - cx) ** 2 + (yy - cy) ** 2 > rad * rad) continue;
        if (t[idx(xx, yy)] === OPEN) t[idx(xx, yy)] = FOREST;
      }
  }
  return { seed, terrain: t };
}
