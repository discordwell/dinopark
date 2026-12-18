#!/usr/bin/env node
// Dinopark design E, "Front and back": an abstract simulation of the day rules.
// Run: node sim.mjs            (no dependencies; writes ./parks/*.json and *.txt)
// Every constant marked GUESS is a starting value the design labels as a guess.

import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SEEDS = Number(process.env.SEEDS || 200);
const GOALS = Number(process.env.GOALS || 1);     // scale every round's goal, to test how sharp the goals are
const W = 30, H = 20, N = W * H;
const CELL_M = 24;                       // one cell walked at night, metres (inventory.md)
const idx = (x, y) => y * W + x;
const X = i => i % W, Y = i => (i / W) | 0;
const cheb = (a, b) => Math.max(Math.abs(X(a) - X(b)), Math.abs(Y(a) - Y(b)));

function rng32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------- the rules' numbers ----------
const FREE = 0, WALK = 1, LANE = 2, PEN = 3, BLD = 4, UNDER = 5;
const SPECIES = {
  gallimimus:    { side: 4, price: 5,  draw: 10, danger: 0,   hunter: false, large: false, round: 0, ch: 'g' },
  triceratops:   { side: 4, price: 7,  draw: 14, danger: 0.5, hunter: false, large: false, round: 0, ch: 't' },
  stegosaurus:   { side: 4, price: 7,  draw: 13, danger: 0.5, hunter: false, large: false, round: 0, ch: 's' },
  diplodocus:    { side: 5, price: 10, draw: 18, danger: 0.2, hunter: false, large: false, round: 1, ch: 'D' },
  compy:         { side: 3, price: 4,  draw: 9,  danger: 1,   hunter: false, large: false, round: 1, ch: 'c' },
  dilophosaurus: { side: 3, price: 9,  draw: 22, danger: 1.5, hunter: true,  large: false, round: 2, ch: 'd' },
  velociraptor:  { side: 4, price: 13, draw: 32, danger: 2.5, hunter: true,  large: false, round: 2, ch: 'r' },
  tyrannosaur:   { side: 5, price: 25, draw: 60, danger: 3,   hunter: true,  large: true,  round: 4, ch: 'T' },
};
const FENCE = {
  wire:     { price: 0, risk: 1.0, view: 1.0, grade: 0 },
  electric: { price: 3, risk: 0.5, view: 1.0, grade: 1 },
  moat:     { price: 6, risk: 0.2, view: 0.9, grade: 2 },
};
const STAR_SHARE = [0, 0.4, 0.7, 1.0];       // share of an animal's draw at 0..3 stars
const NOVELTY = [1, 0.6, 0.35];             // 1st, 2nd, 3rd+ pen of one species
const PRICE = { yard: 8, station: 10, seat: 4, helipad: 6, armoury: 8, weapon: 1 };
const UPKEEP = { yard: 0.4, station: 0.4, armoury: 0.4 };
const EAST = 24;                             // the East Shore starts at this column; its animals count afresh
const KEEPER_REACH = 14;                     // lane steps from a yard to a pen's back
const SIGHT = 2;                             // guests see the back within 2 cells of a viewing spot
const REG_RADIUS = 10;                       // "500 m" = 10 cells, straight line
const INCOME_RATE = 0.08;                    // cash a day per $ of value  GUESS
const ROUNDS = [
  { name: 'Seed',     days: 2, fund: 25,  target: 10,  maxX: 11, adds: 'pens, the path: star 1 Seen' },
  { name: 'Series A', days: 3, fund: 48,  target: 36,  maxX: 11, adds: 'keeper yard, lanes: star 2 Kept' },
  { name: 'Series B', days: 3, fund: 55,  target: 84,  maxX: 17, adds: 'star 3 Unspoilt; hunters; the Meadow parcel' },
  { name: 'Licence',  days: 3, fund: 50,  target: 104, maxX: 17, adds: 'control room; station within 500 m' },
  { name: 'Pre-IPO',  days: 3, fund: 75,  target: 158, maxX: 23, adds: 'tyrannosaur; armoury; the Ridge parcel' },
  { name: 'IPO',      days: 4, fund: 80,  target: 250, maxX: 29, adds: 'assembly point; the East Shore' },
];
for (const r of ROUNDS) r.target = Math.round(r.target * GOALS);
// Night band (R99: 15 to 25 minutes). GUESS: 1.5 m/s effective while sneaking.
const NIGHT = { lmin: 1500, lmax: 2100, speed: 1.5, minTasks: 3, maxTasks: 6, dmin: 2.6, dmax: 3.4 };
// Seconds a person spends, for the session-length estimate. All GUESSES.
const SECS = { advisor: { place: 30 }, money: { place: 40 }, careful: { place: 40 }, day: 20, card: 20, siren: 15 };

// ---------- a tiny heap Dijkstra over cells ----------
const hd = new Float64Array(8192), hi = new Int32Array(8192);
function dij(sources, enter, maxX) {
  const dist = new Float64Array(N).fill(Infinity), prev = new Int32Array(N).fill(-1);
  let n = 0;
  const push = (d, i) => {
    let k = n++; hd[k] = d; hi[k] = i;
    while (k > 0) { const p = (k - 1) >> 1; if (hd[p] <= hd[k]) break; const td = hd[p], ti = hi[p]; hd[p] = hd[k]; hi[p] = hi[k]; hd[k] = td; hi[k] = ti; k = p; }
  };
  const pop = () => {
    const d = hd[0], i = hi[0]; n--; hd[0] = hd[n]; hi[0] = hi[n];
    let k = 0;
    for (;;) { let c = 2 * k + 1; if (c >= n) break; if (c + 1 < n && hd[c + 1] < hd[c]) c++; if (hd[k] <= hd[c]) break; const td = hd[k], ti = hi[k]; hd[k] = hd[c]; hi[k] = hi[c]; hd[c] = td; hi[c] = ti; k = c; }
    return [d, i];
  };
  for (const s of sources) { dist[s] = 0; push(0, s); }
  while (n > 0) {
    const [d, i] = pop();
    if (d > dist[i]) continue;
    const x = X(i), y = Y(i);
    for (let k = 0; k < 4; k++) {
      const nx = x + (k === 0 ? 1 : k === 1 ? -1 : 0), ny = y + (k === 2 ? 1 : k === 3 ? -1 : 0);
      if (nx < 0 || ny < 0 || nx > maxX || ny >= H) continue;
      const j = idx(nx, ny), c = enter(j);
      if (c === Infinity) continue;
      if (d + c < dist[j] - 1e-9) { dist[j] = d + c; prev[j] = i; push(d + c, j); }
    }
  }
  return { dist, prev };
}

// ---------- the park ----------
const PLAZA = idx(6, 17), LAB_WALK = idx(7, 17), LAB_LANE = idx(10, 17);
function newPark(seed) {
  const r = rng32(seed * 7919 + 13);
  const s = {
    seed, terrain: new Uint8Array(N), kind: new Uint8Array(N), obj: new Int16Array(N).fill(-1),
    pens: [], blds: [], cash: ROUNDS[0].fund, round: 0, maxX: ROUNDS[0].maxX,
    armed: false, sinceArmed: 0, attackAt: 0, grade: 0,
  };
  let ry = 2 + Math.floor(r() * 4);
  for (let x = 0; x < W; x++) {                    // one river, rows 1 to 6; a path may bridge it
    s.terrain[idx(x, ry)] = 2;
    if (r() < 0.35) { ry = Math.min(6, Math.max(1, ry + (r() < 0.5 ? -1 : 1))); s.terrain[idx(x, ry)] = 2; }
  }
  for (let k = 0; k < 3; k++) {                    // ridges: nothing crosses
    const len = 4 + Math.floor(r() * 4), x0 = Math.floor(r() * W), y0 = 7 + Math.floor(r() * 7), hz = r() < 0.5;
    for (let j = 0; j < len; j++) {
      const x = hz ? x0 + j : x0, y = hz ? y0 : y0 + j;
      if (x < W && y < 15 && !(x <= 11 && y >= 12)) s.terrain[idx(x, y)] = 1;
    }
  }
  const put = (type, x, y) => {
    for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) { s.kind[idx(x + dx, y + dy)] = BLD; s.obj[idx(x + dx, y + dy)] = 1000 + s.blds.length; }
    s.blds.push({ type, x, y, door: -1, armoury: false, weapons: 0 });
  };
  put('vc', 5, 18); put('lab', 8, 18);
  s.blds[0].door = PLAZA; s.blds[1].door = LAB_LANE;
  for (let x = 4; x <= 7; x++) s.kind[idx(x, 17)] = WALK;
  s.kind[LAB_LANE] = LANE; s.kind[idx(10, 18)] = LANE;
  return s;
}
function clone(s) {
  return { ...s, terrain: s.terrain, kind: s.kind.slice(), obj: s.obj.slice(), pens: s.pens.map(p => ({ ...p })), blds: s.blds.map(b => ({ ...b })) };
}
const of = (s, type) => s.blds.filter(b => b.type === type);
const seatOf = s => s.blds.find(b => b.type === 'seat');
const helipadOf = s => s.blds.find(b => b.type === 'helipad');

function footprintFree(s, x, y, w, h, isPen) {
  if (x < 0 || y < 0 || x + w - 1 > s.maxX || y + h > H) return false;
  for (let dy = 0; dy < h; dy++) for (let dx = 0; dx < w; dx++) { const i = idx(x + dx, y + dy); if (s.kind[i] !== FREE || s.terrain[i] !== 0) return false; }
  // Rule 2: the verge. A pen never touches another pen, corners included, so there is always a way between them.
  if (isPen) for (let yy = y - 1; yy <= y + h; yy++) for (let xx = x - 1; xx <= x + w; xx++) {
    if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
    if (s.kind[idx(xx, yy)] === PEN) return false;
  }
  return true;
}
function ringCells(x, y, w, h) {
  const out = [];
  for (let i = 0; i < w; i++) { if (y - 1 >= 0) out.push(idx(x + i, y - 1)); if (y + h < H) out.push(idx(x + i, y + h)); }
  for (let j = 0; j < h; j++) { if (x - 1 >= 0) out.push(idx(x - 1, y + j)); if (x + w < W) out.push(idx(x + w, y + j)); }
  return out;
}
function viewMask(s) {            // cells guests can see from any pen's viewing spot
  const m = new Uint8Array(N);
  for (const p of s.pens) {
    const vx = X(p.view), vy = Y(p.view);
    for (let dy = -SIGHT; dy <= SIGHT; dy++) for (let dx = -SIGHT; dx <= SIGHT; dx++) {
      const x = vx + dx, y = vy + dy; if (x >= 0 && y >= 0 && x < W && y < H) m[idx(x, y)] = 1;
    }
  }
  return m;
}
const isWalk = k => k === WALK || k === UNDER, isLane = k => k === LANE || k === UNDER;

// A path that lays itself: cheapest route from the network to one of `targets`.
// Rule 4. mode 'walk' or 'lane'. Returns { cell, money } or null. Mutates s.
function costMaps(s, mode, mask) {
  const src = [];
  for (let i = 0; i < N; i++) if (mode === 'walk' ? isWalk(s.kind[i]) : isLane(s.kind[i])) src.push(i);
  const enter = mode === 'walk'
    ? i => { const t = s.terrain[i], k = s.kind[i]; if (t === 1) return Infinity; if (k === FREE) return t === 2 ? 1.0 : 0.2; if (k === LANE) return 1.0; if (k === WALK || k === UNDER) return 0; return Infinity; }
    : i => { const t = s.terrain[i], k = s.kind[i]; if (t === 1) return Infinity; if (k === FREE) return (t === 2 ? 1.0 : 0.1) + (mask && mask[i] ? 1.5 : 0); if (k === WALK) return 1.0 + (mask && mask[i] ? 3 : 0); if (k === LANE || k === UNDER) return 0; return Infinity; };
  return dij(src, enter, s.maxX);
}
function spur(s, mode, targets, ownView) {
  const mask = mode === 'lane' ? viewMask(s) : null;
  if (mask && ownView >= 0) for (let i = 0; i < N; i++) if (cheb(i, ownView) <= SIGHT) mask[i] = 1;
  const { dist, prev } = costMaps(s, mode, mask);
  let best = -1, bd = Infinity;
  for (const t of targets) {
    if (t === ownView) continue;
    const k = s.kind[t];
    if (k === PEN || k === BLD) continue;
    if (mode === 'lane' && k === WALK) continue;          // a gate is never on the guest path
    let d = dist[t];
    if (mode === 'lane' && ownView >= 0 && cheb(t, ownView) <= SIGHT) d += 3;
    if (d < bd) { bd = d; best = t; }
  }
  if (best < 0) return null;
  let money = 0;
  for (let c = best; c >= 0; c = prev[c]) {
    const k = s.kind[c], t = s.terrain[c];
    if (mode === 'walk') {
      if (k === FREE) { s.kind[c] = WALK; money += t === 2 ? 1.0 : 0.2; }
      else if (k === LANE) { s.kind[c] = UNDER; money += 1.0; }
    } else {
      if (k === FREE) { s.kind[c] = LANE; money += t === 2 ? 1.0 : 0.1; }
      else if (k === WALK) { s.kind[c] = UNDER; money += 1.0; }
    }
  }
  return { cell: best, money };
}

function placePen(s, spName, x, y, fence) {     // returns cost in $M or null; mutates s
  const sp = SPECIES[spName], k = sp.side;
  if (!footprintFree(s, x, y, k, k, true)) return null;
  const id = s.pens.length;
  for (let dy = 0; dy < k; dy++) for (let dx = 0; dx < k; dx++) { s.kind[idx(x + dx, y + dy)] = PEN; s.obj[idx(x + dx, y + dy)] = id; }
  const ring = ringCells(x, y, k, k);
  const w = spur(s, 'walk', ring, -1);
  if (!w) return null;
  let cost = sp.price + FENCE[fence].price + w.money;
  const pen = { id, sp: spName, x, y, side: k, fence, view: w.cell, gate: -1, closed: 0, stars: 0 };
  s.pens.push(pen);
  if (s.round >= 1 && of(s, 'yard').length) { const l = spur(s, 'lane', ring, pen.view); if (l) { pen.gate = l.cell; cost += l.money; } }
  return cost;
}
function placeBuilding(s, type, x, y, connect) {
  if (!footprintFree(s, x, y, 2, 2)) return null;
  const b = { type, x, y, door: -1, armoury: false, weapons: 0 };
  for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) { s.kind[idx(x + dx, y + dy)] = BLD; s.obj[idx(x + dx, y + dy)] = 1000 + s.blds.length; }
  const mode = type === 'seat' || type === 'helipad' ? 'walk' : type === 'yard' ? 'lane' : connect;
  const sp = spur(s, mode, ringCells(x, y, 2, 2), -1);
  if (!sp) return null;
  b.door = sp.cell;
  let cost = PRICE[type] + sp.money;
  s.blds.push(b);
  if (type === 'yard') for (const p of s.pens) if (p.gate < 0) {
    const l = spur(s, 'lane', ringCells(p.x, p.y, p.side, p.side), p.view);
    if (l) { p.gate = l.cell; cost += l.money; }
  }
  return cost;
}

// Rules 1 to 3: stars and value.
function laneSteps(s) {
  const steps = new Int16Array(N).fill(-1), q = [];
  for (const y of of(s, 'yard')) if (y.door >= 0) { steps[y.door] = 0; q.push(y.door); }
  for (let h = 0; h < q.length; h++) {
    const i = q[h], x = X(i), y = Y(i);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
      const j = idx(nx, ny); if (steps[j] < 0 && isLane(s.kind[j])) { steps[j] = steps[i] + 1; q.push(j); }
    }
  }
  return steps;
}
function backInSight(s, v) {
  const vx = X(v), vy = Y(v);
  for (let dy = -SIGHT; dy <= SIGHT; dy++) for (let dx = -SIGHT; dx <= SIGHT; dx++) {
    const x = vx + dx, y = vy + dy; if (x < 0 || y < 0 || x >= W || y >= H) continue;
    const i = idx(x, y), k = s.kind[i];
    if (k === LANE) return true;
    if (k === BLD) { const t = s.blds[s.obj[i] - 1000].type; if (t === 'yard' || t === 'station') return true; }
  }
  return false;
}
function evalPark(s) {
  const steps = laneSteps(s), seat = seatOf(s), count = {};
  let value = 0;
  for (const p of s.pens) {
    const sp = SPECIES[p.sp], ring = ringCells(p.x, p.y, p.side, p.side);
    const views = ring.filter(i => isWalk(s.kind[i]));
    let stars = 0;
    if (views.length) {
      stars = 1;
      if (s.round >= 1 && ring.some(i => isLane(s.kind[i]) && steps[i] >= 0 && steps[i] <= KEEPER_REACH)) {
        stars = 2;
        if (s.round >= 2 && views.some(v => !backInSight(s, v))) stars = 3;
      }
    }
    p.stars = stars;
    const key = p.sp + (p.x >= EAST ? '/E' : ''), nth = count[key] = (count[key] || 0) + 1;
    let v = sp.draw * STAR_SHARE[stars] * NOVELTY[Math.min(nth, 3) - 1] * FENCE[p.fence].view;
    if (seat) { const dx = Math.max(p.x - (seat.x + 1), seat.x - (p.x + p.side - 1), 0), dy = Math.max(p.y - (seat.y + 1), seat.y - (p.y + p.side - 1), 0); if (Math.max(dx, dy) <= 4) v *= 1.1; }
    p.value = p.closed ? 0 : v;
    value += p.value;
  }
  s.value = value;
  return value;
}

// ---------- regulation (the letter) ----------
function uncovered(s) {
  const st = of(s, 'station'), out = [];
  for (let i = 0; i < N; i++) if (isWalk(s.kind[i])) {
    let ok = false;
    for (const b of st) { const dx = X(i) - (b.x + 0.5), dy = Y(i) - (b.y + 0.5); if (dx * dx + dy * dy <= REG_RADIUS * REG_RADIUS) { ok = true; break; } }
    if (!ok) out.push(i);
  }
  return out;
}
const largePens = s => s.pens.filter(p => SPECIES[p.sp].large);
const weaponsHeld = s => of(s, 'station').reduce((a, b) => a + (b.armoury ? b.weapons : 0), 0);
function breaches(s) {                       // list of unmet regulations, in the order they arrive
  const out = [];
  if (s.round >= 3) { if (!seatOf(s)) out.push('seat'); if (uncovered(s).length) out.push('station'); }
  if (s.round >= 4) {
    if (largePens(s).some(p => FENCE[p.fence].grade < 1)) out.push('fence');
    if (weaponsHeld(s) < 3 * largePens(s).length) out.push('armoury');
  }
  if (s.round >= 5 && !helipadOf(s)) out.push('helipad');
  return out;
}

// ---------- walking distances over the built park (the spirit) ----------
function walkDij(s, sources, crossPens) {
  // steps over path, lane and underpass cells; the lab joins the two networks;
  // an empty pen is a way from its viewing spot to its back gate.
  const extra = new Map();
  const link = (a, b, w) => { if (!extra.has(a)) extra.set(a, []); if (!extra.has(b)) extra.set(b, []); extra.get(a).push([b, w]); extra.get(b).push([a, w]); };
  link(LAB_WALK, LAB_LANE, 3);
  if (crossPens) for (const p of crossPens) if (p.gate >= 0) link(p.view, p.gate, p.side + 1);
  const dist = new Float64Array(N).fill(Infinity), dark = new Float64Array(N), prev = new Int32Array(N).fill(-1), done = new Uint8Array(N);
  for (const i of sources) if (i >= 0) dist[i] = 0;
  for (;;) {
    let u = -1, bd = Infinity;
    for (let i = 0; i < N; i++) if (!done[i] && dist[i] < bd) { bd = dist[i]; u = i; }
    if (u < 0) break;
    done[u] = 1;
    const x = X(u), y = Y(u);
    const relax = (j, w, dk) => { if (dist[u] + w < dist[j]) { dist[j] = dist[u] + w; dark[j] = dark[u] + dk; prev[j] = u; } };
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
      const j = idx(nx, ny), k = s.kind[j];
      if (k === WALK || k === UNDER) relax(j, 1, 0); else if (k === LANE) relax(j, 1, 1);
    }
    const ex = extra.get(u); if (ex) for (const [j, w] of ex) relax(j, w, w);
  }
  return { dist, dark, prev };
}
function pathCells(prev, to) { const out = []; for (let c = to; c >= 0; c = prev[c]) out.push(c); return out; }

// ---------- one day ----------
function runDay(s, log, r) {
  const stations = of(s, 'station');
  const posts = stations.length ? stations.map(b => b.door) : [LAB_WALK];
  const arm = stations.filter(b => b.armoury).map(b => b.door);
  let dAll = null, dArm = null;
  for (const p of s.pens) {
    const sp = SPECIES[p.sp];
    const chance = sp.danger * 0.04 * FENCE[p.fence].risk * (s.round >= 1 && p.stars < 2 ? 2 : 1);
    if (r() < chance) {
      log.sirens++;
      dAll = dAll || walkDij(s, posts, null); if (arm.length) dArm = dArm || walkDij(s, arm, null);
      let steps = sp.large && dArm ? dArm.dist[p.view] : dAll.dist[p.view];
      if (!isFinite(steps)) steps = 40;
      s.cash -= Math.min(6, 1 + 0.15 * steps);
      if (steps > 15) p.closed = 1;
      log.respSteps.push(steps);
    }
  }
  const value = evalPark(s);
  let upkeep = of(s, 'yard').length * UPKEEP.yard;
  for (const b of stations) upkeep += UPKEEP.station + (b.armoury ? UPKEEP.armoury : 0);
  const ok = breaches(s).length === 0;
  s.cash += (ok ? INCOME_RATE * value : 0) - upkeep;
  for (const p of s.pens) p.closed = 0;
  log.days++;
  return { value, ok };
}

// ---------- shared helpers for the scripted players ----------
function legal2x2(s) {      // plots a path can reach
  const out = [], dW = costMaps(s, 'walk', null).dist;
  for (let y = 0; y < H - 1; y++) for (let x = 0; x <= s.maxX - 1; x++) if (footprintFree(s, x, y, 2, 2) && ringCells(x, y, 2, 2).some(i => isFinite(dW[i]))) out.push([x, y]);
  return out;
}
function penSpots(s, side, dW, dL) {
  const out = [], useL = s.round >= 1 && of(s, 'yard').length > 0;
  for (let y = 0; y + side <= H; y++) for (let x = 0; x + side - 1 <= s.maxX; x++) {
    if (!footprintFree(s, x, y, side, side, true)) continue;
    let w = Infinity, l = Infinity;
    for (const c of ringCells(x, y, side, side)) { if (dW[c] < w) w = dW[c]; if (dL[c] < l) l = dL[c]; }
    if (!isFinite(w)) continue;
    out.push({ x, y, w, l: useL ? (isFinite(l) ? l : 5) : 0 });
  }
  return out;
}
function tryState(s, fn) { const c = clone(s); const cost = fn(c); if (cost === null || cost > c.cash + 1e-9) return null; c.cash -= cost; return { state: c, cost, value: evalPark(c) }; }
const owned = (s, sp) => s.pens.filter(p => p.sp === sp).length;
const ownedIn = (s, sp, east) => s.pens.filter(p => p.sp === sp && (p.x >= EAST) === east).length;
const unlocked = s => Object.keys(SPECIES).filter(k => SPECIES[k].round <= s.round);
function stationCover(s, x, y, unc) { let n = 0; for (const i of unc) { const dx = X(i) - (x + 0.5), dy = Y(i) - (y + 0.5); if (dx * dx + dy * dy <= REG_RADIUS * REG_RADIUS) n++; } return n; }
function nearWalkDist(s, x, y) { let b = 99; for (let i = 0; i < N; i++) if (isWalk(s.kind[i])) { const d = Math.abs(X(i) - x) + Math.abs(Y(i) - y); if (d < b) b = d; } return b; }
function centroid(pens) { if (!pens.length) return [6, 14]; let x = 0, y = 0; for (const p of pens) { x += p.x + p.side / 2; y += p.y + p.side / 2; } return [x / pens.length, y / pens.length]; }
function certify(s, station, weapons) {
  return tryState(s, c => { const b = c.blds[s.blds.indexOf(station)]; let cost = weapons * PRICE.weapon; if (!b.armoury) { b.armoury = true; cost += PRICE.armoury; } b.weapons += weapons; return cost; });
}
function upgradeFence(s, pen, fence) {
  return tryState(s, c => { const p = c.pens[pen.id]; const cost = FENCE[fence].price - FENCE[p.fence].price; p.fence = fence; return cost; });
}

// Rule 9: a pen can be sold for half its animal's price; its paths stay.
function sellWorstPen(s, why) {
  return tryState(s, c => {
    if (!c.pens.length) return null;
    evalPark(c);
    const worst = [...c.pens].sort((p, q) => p.value - q.value)[0];
    c.pens = c.pens.filter(p => p !== worst);
    for (let i = 0; i < N; i++) if (c.kind[i] === PEN) { if (c.obj[i] === worst.id) { c.kind[i] = FREE; c.obj[i] = -1; } else if (c.obj[i] > worst.id) c.obj[i]--; }
    c.pens.forEach((p, k) => { p.id = k; });
    c.sold = (c.sold || 0) + 1;
    if (why === 'regulation') c.soldForReg = (c.soldForReg || 0) + 1;
    return -SPECIES[worst.sp].price / 2;
  });
}
function needsRoom(s) {
  const b = breaches(s)[0];
  if (!['seat', 'station', 'helipad'].includes(b)) return false;
  const spots = legal2x2(s);
  if (b === 'station') { const unc = uncovered(s); return !spots.some(([x, y]) => stationCover(s, x, y, unc) > 0); }
  if (b === 'helipad') { const seat = seatOf(s); return !spots.some(([x, y]) => Math.hypot(x - seat.x, y - seat.y) >= REG_RADIUS); }
  return !spots.length;
}

// The advisor: the one thing it names next (section 4's voice). Shared by all three players.
function advise(s, target) {
  const br = breaches(s);
  if (s.round >= 1 && !of(s, 'yard').length) return 'yard';
  if (br.length) return br[0];
  if (s.round >= 1 && s.pens.some(p => p.stars < 2)) return 'yard2';
  if (s.value < target || s.round === 5) return 'animal';
  return 'open';
}

// --- player 1: does only what the advisor says, where the advisor's highlight is ---
function advisorBot(s, target, memo) {
  evalPark(s);
  if (needsRoom(s)) return sellWorstPen(s, 'regulation');       // "No room. Sell a pen."
  const a = advise(s, target);
  if (a === 'open') return null;
  const spots = legal2x2(s);
  const nearest = (cx, cy, ok) => { let b = null, bd = Infinity; for (const [x, y] of spots) { if (ok && !ok(x, y)) continue; const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy); if (d < bd) { bd = d; b = [x, y]; } } return b; };
  if (a === 'yard' || a === 'yard2') {
    if (a === 'yard2' && memo.yard2 === s.pens.length) return animal();     // a yard did not help: move on
    const unk = a === 'yard2' ? s.pens.filter(p => p.stars < 2) : s.pens, [cx, cy] = centroid(unk), p = nearest(cx, cy);
    if (a === 'yard2') memo.yard2 = s.pens.length;
    return p && tryState(s, c => placeBuilding(c, 'yard', p[0], p[1]));
  }
  if (a === 'seat') { const p = nearest(6, 16); return p && tryState(s, c => placeBuilding(c, 'seat', p[0], p[1])); }
  if (a === 'station') {
    const unc = uncovered(s); let b = null, bs = -Infinity;
    for (const [x, y] of spots) { const sc = stationCover(s, x, y, unc) * 100 - nearWalkDist(s, x, y); if (sc > bs) { bs = sc; b = [x, y]; } }
    return b && tryState(s, c => placeBuilding(c, 'station', b[0], b[1], ringCells(b[0], b[1], 2, 2).some(i => isWalk(s.kind[i])) ? 'walk' : 'lane'));
  }
  if (a === 'fence') { const p = largePens(s).find(p => FENCE[p.fence].grade < 1); return upgradeFence(s, p, 'electric'); }
  if (a === 'armoury') { const st = of(s, 'station')[0]; return st ? certify(s, st, 3 * largePens(s).length - weaponsHeld(s)) : null; }
  if (a === 'helipad') { const seat = seatOf(s); const p = nearest(seat.x, seat.y, (x, y) => Math.hypot(x - seat.x, y - seat.y) >= REG_RADIUS); return p && tryState(s, c => placeBuilding(c, 'helipad', p[0], p[1])); }
  return animal();
  function animal() {
    // the advisor names the best-drawing animal you do not have yet; you put it where the hand says it is cheapest
    const names = unlocked(s).filter(k => SPECIES[k].price + 2 <= s.cash - (SPECIES[k].large ? 14 : 0));
    if (!names.length) return null;
    names.sort((p, q) => (owned(s, p) - owned(s, q)) || (SPECIES[q].draw - SPECIES[p].draw));
    const dW = costMaps(s, 'walk', null).dist, dL = costMaps(s, 'lane', null).dist;
    for (const name of names.slice(0, 2)) {
      const list = penSpots(s, SPECIES[name].side, dW, dL).sort((p, q) => (p.w + p.l) - (q.w + q.l));
      for (const sp of list.slice(0, 2)) { const t = tryState(s, c => placePen(c, name, sp.x, sp.y, SPECIES[name].large && s.round >= 4 ? 'electric' : 'wire')); if (t) return t; }
    }
    return null;
  }
}

// --- players 2 and 3 share a pen chooser; they differ in taste ---
function bestPen(s, opts) {
  const dW = costMaps(s, 'walk', null).dist, dL = costMaps(s, 'lane', viewMask(s)).dist;
  const cands = [], bySide = {};
  for (const name of unlocked(s)) {
    const sp = SPECIES[name];
    if (opts.allow && !opts.allow(name)) continue;
    const fence = opts.fence(name), base = sp.price + FENCE[fence].price;
    if (base + 1 > s.cash - opts.reserve) continue;
    const list = bySide[sp.side] = bySide[sp.side] || penSpots(s, sp.side, dW, dL);
    for (const p of list) cands.push({ name, fence, x: p.x, y: p.y, est: sp.draw * NOVELTY[Math.min(ownedIn(s, name, p.x >= EAST), 2)] / (base + p.w + p.l) });
  }
  cands.sort((a, b) => b.est - a.est);
  let best = null;
  const seenName = {};
  for (const c of cands) {                       // real trials: up to 2 spots for each of the best animals, 5 in all
    if ((seenName[c.name] || 0) >= 2) continue;
    seenName[c.name] = (seenName[c.name] || 0) + 1;
    const t = tryState(s, st => placePen(st, c.name, c.x, c.y, c.fence));
    if (t && s.cash - t.cost >= opts.reserve) {
      let extra = 0;
      if (s.round >= 3 && uncovered(t.state).length) extra += PRICE.station + 1;
      if (s.round >= 4 && SPECIES[c.name].large) extra += 3 * PRICE.weapon + (of(s, 'station').some(b => b.armoury) ? 0 : PRICE.armoury);
      let gain = t.value - s.value;
      const np = t.state.pens[t.state.pens.length - 1];
      if (s.round >= 1 && np.stars === 1) { gain += SPECIES[c.name].draw * (STAR_SHARE[2] - STAR_SHARE[1]) * NOVELTY[Math.min(ownedIn(s, c.name, c.x >= EAST), 2)]; extra += PRICE.yard + 2; }   // plan: a yard beside it next
      t.ratio = gain / (t.cost + extra);
      t.extra = extra;
      if (s.cash - t.cost - extra >= 0 && (!best || t.ratio > best.ratio)) best = t;
    }
    if (Object.values(seenName).reduce((a, b) => a + b, 0) >= 5) break;
  }
  return best;
}
function bestYard(s, focusPens) {
  const [cx, cy] = centroid(focusPens.length ? focusPens : s.pens), mask = viewMask(s);
  const spots = legal2x2(s).filter(([x, y]) => !mask[idx(x, y)] && !mask[idx(x + 1, y)] && !mask[idx(x, y + 1)] && !mask[idx(x + 1, y + 1)])
    .sort((a, b) => Math.hypot(a[0] - cx, a[1] - cy) - Math.hypot(b[0] - cx, b[1] - cy)).slice(0, 4);
  let best = null;
  for (const [x, y] of spots) { const t = tryState(s, c => placeBuilding(c, 'yard', x, y)); if (t && (!best || t.value - t.cost > best.value - best.cost)) best = t; }
  return best;
}

// --- player 2: optimises money and nothing else ---
function moneyBot(s, target, memo) {
  evalPark(s);
  if (needsRoom(s)) return sellWorstPen(s, 'regulation');
  if (s.round >= 1 && !of(s, 'yard').length) return bestYard(s, []);
  const br = breaches(s);
  if (br.length) {
    const b = br[0], spots = legal2x2(s), mask = viewMask(s);
    const hidden = ([x, y]) => !mask[idx(x, y)] && !mask[idx(x + 1, y)] && !mask[idx(x, y + 1)] && !mask[idx(x + 1, y + 1)];
    if (b === 'seat') {                       // beside the best-drawing pen: its 10% is free money
      const top = [...s.pens].sort((p, q) => q.value - p.value)[0];
      const near = spots.filter(([x, y]) => top && Math.max(Math.abs(x - (top.x + top.side / 2)), Math.abs(y - (top.y + top.side / 2))) <= 5).slice(0, 12);
      let best = null;
      for (const [x, y] of (near.length ? near : spots.slice(0, 6))) { const t = tryState(s, c => placeBuilding(c, 'seat', x, y)); if (t && (!best || t.value - t.cost > best.value - best.cost)) best = t; }
      return best;
    }
    if (b === 'station') {                    // fewest stations, out of the guests' sight, cheapest lane
      const unc = uncovered(s), dL = costMaps(s, 'lane', mask).dist;
      const scored = spots.map(([x, y]) => ({ x, y, n: stationCover(s, x, y, unc), hid: hidden([x, y]), l: Math.min(...ringCells(x, y, 2, 2).map(i => dL[i])) })).filter(o => o.n > 0 && isFinite(o.l));
      const top = Math.max(0, ...scored.map(o => o.n));
      const sc = scored.filter(o => o.n >= top * 0.9).sort((p, q) => (q.hid - p.hid) || (p.l - q.l)).slice(0, 3);
      let best = null;
      for (const o of sc) { const t = tryState(s, c => placeBuilding(c, 'station', o.x, o.y, 'lane')); if (t && (!best || (t.value - t.cost) > (best.value - best.cost) + 1e-9)) best = t; }
      return best;
    }
    if (b === 'fence') return upgradeFence(s, largePens(s).find(p => FENCE[p.fence].grade < 1), 'electric');
    if (b === 'armoury') { const st = of(s, 'station'); const a = st.find(x => x.armoury) || st[0]; return a ? certify(s, a, 3 * largePens(s).length - weaponsHeld(s)) : null; }
    if (b === 'helipad') {                    // the cheapest legal plot
      const seat = seatOf(s), dW = costMaps(s, 'walk', null).dist;
      const sc = spots.filter(([x, y]) => Math.hypot(x - seat.x, y - seat.y) >= REG_RADIUS).map(([x, y]) => ({ x, y, w: Math.min(...ringCells(x, y, 2, 2).map(i => dW[i])) })).sort((p, q) => p.w - q.w)[0];
      return sc ? tryState(s, c => placeBuilding(c, 'helipad', sc.x, sc.y)) : null;
    }
  }
  const pen = bestPen(s, { reserve: 0, fence: n => (SPECIES[n].large ? 'electric' : 'wire') });
  const unk = s.pens.filter(p => p.stars < 2);
  if (s.round >= 1 && unk.length && memo.yard2 !== s.pens.length) {
    memo.yard2 = s.pens.length;
    const y = bestYard(s, unk);
    if (y && y.value - s.value > y.cost && (!pen || (y.value - s.value) / y.cost > pen.ratio)) return y;
  }
  return pen && pen.ratio >= 0.05 ? pen : null;
}

// --- player 3: careful ---
function carefulBot(s, target, memo) {
  evalPark(s);
  if (needsRoom(s)) return sellWorstPen(s, 'regulation');
  if (s.round >= 1 && !of(s, 'yard').length) return bestYard(s, []);
  const br = breaches(s), spots = legal2x2(s);
  const hunters = s.pens.filter(p => SPECIES[p.sp].hunter);
  const farFromHunters = ([x, y]) => hunters.every(p => Math.max(Math.abs(x - (p.x + p.side / 2)), Math.abs(y - (p.y + p.side / 2))) >= 6);
  const stationAt = unc => {                  // on the guest path, where it covers most
    let b = null, bs = -Infinity;
    for (const [x, y] of spots) { const n = stationCover(s, x, y, unc); if (!n) continue; const sc = n * 100 - nearWalkDist(s, x, y) * 10; if (sc > bs) { bs = sc; b = [x, y]; } }
    return b && tryState(s, c => placeBuilding(c, 'station', b[0], b[1], 'walk'));
  };
  if (br.length) {
    const b = br[0];
    if (b === 'seat') { const ok = spots.filter(farFromHunters).sort((p, q) => Math.hypot(p[0] - 6, p[1] - 16) - Math.hypot(q[0] - 6, q[1] - 16))[0] || spots[0]; return ok && tryState(s, c => placeBuilding(c, 'seat', ok[0], ok[1])); }
    if (b === 'station') return stationAt(uncovered(s));
    if (b === 'fence') return upgradeFence(s, largePens(s).find(p => FENCE[p.fence].grade < 1), 'moat');
    if (b === 'armoury') {                    // the armoury nearest the animal it is for
      const need = 3 * largePens(s).length - weaponsHeld(s), big = largePens(s)[0], st = of(s, 'station');
      const a = [...st].sort((p, q) => Math.hypot(p.x - big.x, p.y - big.y) - Math.hypot(q.x - big.x, q.y - big.y))[0];
      return a ? certify(s, a, need) : null;
    }
    if (b === 'helipad') { const seat = seatOf(s); const ok = spots.filter(([x, y]) => Math.hypot(x - seat.x, y - seat.y) >= REG_RADIUS).sort((p, q) => Math.hypot(p[0] - seat.x, p[1] - seat.y) - Math.hypot(q[0] - seat.x, q[1] - seat.y))[0]; return ok && tryState(s, c => placeBuilding(c, 'helipad', ok[0], ok[1])); }
  }
  const unk = s.pens.filter(p => p.stars < 2);
  if (s.round >= 1 && unk.length && memo.yard2 !== s.pens.length) { memo.yard2 = s.pens.length; const y = bestYard(s, unk); if (y && y.value > s.value) return y; }
  const fence = n => (SPECIES[n].hunter ? 'moat' : SPECIES[n].danger >= 1 ? 'electric' : 'wire');
  if (s.value < target * 1.05) {
    // plant-eaters first; a hunter only once every plant-eater is in the park, and one pen of each
    const grazers = unlocked(s).filter(n => !SPECIES[n].hunter);
    const allGrazers = grazers.every(n => owned(s, n) > 0);
    const pen = bestPen(s, { reserve: 4, fence, allow: n => !SPECIES[n].hunter || (allGrazers && owned(s, n) < 1) });
    if (pen && pen.ratio >= 0.3) return pen;
  }
  // the goal is met, or nothing more fits it: spend on safety beyond the letter
  for (const p of s.pens) if (SPECIES[p.sp].hunter && p.fence !== 'moat' && s.cash >= 12) return upgradeFence(s, p, 'moat');
  if (s.round >= 3 && s.cash >= 18 && of(s, 'station').length < 6 && memo.extra !== s.pens.length) {
    const d = walkDij(s, of(s, 'station').map(b => b.door), null).dist;
    const far = []; for (let i = 0; i < N; i++) if (isWalk(s.kind[i]) && d[i] > 12) far.push(i);
    if (far.length) {
      far.sort((p, q) => d[q] - d[p]);
      const f = far[0], near = spots.filter(([x, y]) => Math.abs(x - X(f)) + Math.abs(y - Y(f)) <= 5).sort((p, q) => nearWalkDist(s, p[0], p[1]) - nearWalkDist(s, q[0], q[1]))[0];
      const t = near && tryState(s, c => placeBuilding(c, 'station', near[0], near[1], 'walk'));
      if (t) return t;
    }
    memo.extra = s.pens.length;
  }
  if (s.round >= 4 && largePens(s).length && s.cash >= 18) {
    const st = of(s, 'station'), plain = st.filter(b => !b.armoury);
    if (st.filter(b => b.armoury).length < 2 && plain.length) { const t = certify(s, plain[plain.length - 1], 3); if (t) return t; }
  }
  if (s.round === 5) { const pen = bestPen(s, { reserve: 4, fence, allow: () => true }); if (pen && pen.ratio >= 0.15) return pen; }
  return null;
}
const BOTS = { advisor: advisorBot, money: moneyBot, careful: carefulBot };

// ---------- the attack (section 8) ----------
function securityGrade(s) {
  const st = of(s, 'station');
  const d = walkDij(s, st.map(b => b.door), null).dist;
  let worst = 0; for (let i = 0; i < N; i++) if (isWalk(s.kind[i])) worst = Math.max(worst, d[i]);
  const hunters = s.pens.filter(p => SPECIES[p.sp].hunter);
  return (st.length > 0 && worst <= 12 ? 1 : 0) + (st.filter(b => b.armoury).length >= 2 ? 1 : 0)
    + (hunters.length > 0 && hunters.every(p => p.fence === 'moat') ? 1 : 0) + (s.pens.every(p => p.stars >= 2) ? 1 : 0);
}
const walkCells = s => { let n = 0; for (let i = 0; i < N; i++) if (isWalk(s.kind[i])) n++; return n; };
const laneCells = s => { let n = 0; for (let i = 0; i < N; i++) if (s.kind[i] === LANE) n++; return n; };

// ---------- the night's generator (section 7) ----------
function perms(a) { if (a.length <= 1) return [a]; const out = []; a.forEach((x, i) => { for (const p of perms([...a.slice(0, i), ...a.slice(i + 1)])) out.push([x, ...p]); }); return out; }
function night(s) {
  evalPark(s);
  const seat = seatOf(s), heli = helipadOf(s);
  if (!seat || !heli) return null;
  const stations = of(s, 'station'), yards = of(s, 'yard');
  // who is out: hunters behind wire or electric fence (the power is off); a moat holds. The headline is always out.
  const hunterPens = s.pens.filter(p => SPECIES[p.sp].hunter);
  const headline = [...hunterPens].sort((p, q) => SPECIES[q.sp].danger - SPECIES[p.sp].danger)[0];
  const loose = hunterPens.filter(p => p.fence !== 'moat' || p === headline);
  const sites = [...s.pens.map(p => ({ cell: p.view, what: 'view' })), ...yards.map(b => ({ cell: b.door, what: 'yard' }))];
  const keyCells = [seat.door, heli.door, ...sites.map(t => t.cell)];
  const D = new Map();
  for (const c of new Set(keyCells)) D.set(c, walkDij(s, [c], loose));
  const d = (a, b) => D.get(a).dist[b];
  const tour = set => {                       // shortest way seat -> every task -> assembly point
    let best = null;
    for (const p of perms(set)) { let L = 0, at = seat.door; for (const c of p) { L += d(at, c); at = c; } L += d(at, heli.door); if (!best || L < best.L) best = { L, order: p }; }
    return best;
  };
  const measure = (set, refuges, armDoors, hunters, bump) => {
    const t = tour(set), stops = [seat.door, ...t.order, heli.door];
    let cells = [], dark = 0;
    for (let k = 0; k + 1 < stops.length; k++) { const r = D.get(stops[k]); dark += r.dark[stops[k + 1]]; cells = cells.concat(pathCells(r.prev, stops[k + 1])); }
    const rd = walkDij(s, refuges, loose).dist;
    let gap = 0; for (const c of cells) if (isFinite(rd[c])) gap = Math.max(gap, rd[c]);
    if (!refuges.length) gap = 99;
    const ad = armDoors.length ? Math.min(...armDoors.map(a => D.get(seat.door).dist[a])) : Infinity;
    const metres = t.L * CELL_M;
    const h = Math.min(1, hunters / 4 + bump), g = Math.min(1, gap * CELL_M / 600), a = Math.min(1, ad * CELL_M / 600), dk = t.L ? dark / t.L : 0;
    const near = new Set(cells);
    const passed = s.pens.filter(p => ringCells(p.x, p.y, p.side, p.side).some(c => near.has(c))).length;
    return { metres, order: t.order, danger: 1 + h + g + a + dk, h, g, a, dk, gapM: gap * CELL_M, armM: ad * CELL_M, passed: s.pens.length ? passed / s.pens.length : 0, tasks: set.length };
  };
  const stationDoors = stations.map(b => b.door), armDoors = stations.filter(b => b.armoury).map(b => b.door);
  const cand = [...new Set(sites.map(t => t.cell))].filter(c => isFinite(d(seat.door, c)) && c !== seat.door && c !== heli.door);
  const direct = d(seat.door, heli.door) * CELL_M;
  // BEFORE: what the park would give with no correction: the three nearest breakages, every loose hunter awake.
  const naive = [...cand].sort((p, q) => d(seat.door, p) - d(seat.door, q)).slice(0, NIGHT.minTasks);
  const before = measure(naive, stationDoors, armDoors, loose.length, 0);
  // AFTER, step 1: choose the breakages so the walk is in the band.
  let set = [];
  for (;;) {
    let pick = null, pickE = Infinity, low = null, lowL = Infinity;
    const aim = (NIGHT.lmin + NIGHT.lmax) / 2 * Math.min(1, (set.length + 1) / NIGHT.minTasks);
    for (const c of cand) {
      if (set.includes(c)) continue;
      const L = tour([...set, c]).L * CELL_M;
      if (L <= NIGHT.lmax && Math.abs(L - aim) < pickE) { pickE = Math.abs(L - aim); pick = c; }
      if (L < lowL) { lowL = L; low = c; }
    }
    const next = pick ?? low; if (next === null) break;
    set.push(next);
    const L = tour(set).L * CELL_M;
    if (set.length >= NIGHT.minTasks && (L >= NIGHT.lmin || set.length >= NIGHT.maxTasks)) break;
    if (set.length >= cand.length) break;
  }
  // step 2: hold the danger in the band with things placed in the park, never with a multiplier.
  const levers = [];
  let refuges = stationDoors.slice(), arms = armDoors.slice(), awake = loose.length, bump = 0;
  let after = measure(set, refuges, arms, awake, bump);
  const routed = after;
  if (after.danger > NIGHT.dmax) { refuges = refuges.concat([PLAZA, LAB_LANE], yards.map(b => b.door)); levers.push('dark refuges'); after = measure(set, refuges, arms, awake, bump); }
  if (after.danger > NIGHT.dmax && stationDoors.length) { arms = stationDoors.slice(); levers.push('a rifle at the first station'); after = measure(set, refuges, arms, awake, bump); }
  while (after.danger > NIGHT.dmax && awake > 2) { awake--; if (!levers.includes('fed hunters')) levers.push('fed hunters'); after = measure(set, refuges, arms, awake, bump); }
  if (after.danger < NIGHT.dmin && yards.length && !set.includes(yards[0].door) && cand.includes(yards[0].door)) {
    // send one breakage to the back: swap the task whose swap keeps the walk longest inside the band
    let best = null;
    for (let k = 0; k < set.length; k++) { const alt = set.slice(); alt[k] = yards[0].door; const L = tour(alt).L * CELL_M; if (L <= NIGHT.lmax * 1.1 && (!best || L > best.L)) best = { alt, L }; }
    if (best) { set = best.alt; levers.push('a breakage at the keeper yard'); after = measure(set, refuges, arms, awake, bump); }
  }
  if (after.danger < NIGHT.dmin) { bump += 0.25; levers.push('the big one stalks from the first relay'); after = measure(set, refuges, arms, awake, bump); }
  if (after.danger < NIGHT.dmin) { bump += 0.25; levers.push('a second pack is let out'); after = measure(set, refuges, arms, awake, bump); }
  const minutes = m => m.metres / NIGHT.speed / 60 + m.tasks * 0.3 + 1.5;
  return {
    direct, loose: loose.length, hunterPens: hunterPens.length, stations: stations.length, armouries: armDoors.length,
    seatToStation: stationDoors.length ? Math.min(...stationDoors.map(a => d(seat.door, a))) * CELL_M : Infinity,
    seatToArmoury: armDoors.length ? Math.min(...armDoors.map(a => d(seat.door, a))) * CELL_M : Infinity,
    seatToHeadline: headline ? d(seat.door, headline.view) * CELL_M : Infinity,
    before, routed, after, minBefore: minutes(before), minAfter: minutes(after), levers,
  };
}

// ---------- one whole first half ----------
function play(seed, who) {
  let s = newPark(seed);
  const r = rng32(seed * 104729 + who.length * 31), bot = BOTS[who], memo = {};
  const log = { who, seed, placements: 0, days: 0, sirens: 0, cards: 0, bridges: 0, phases: 0, stuck: 0, noSpot: 0, ipoPhases: 0, ipoStuck: 0, respSteps: [], roundStart: [], roundEnd: [], secs: 0 };
  const sec = n => { log.secs += n; };
  let how = 'bell';
  outer:
  for (let round = 0; round < ROUNDS.length; round++) {
    const R = ROUNDS[round];
    s.round = round;
    if (round > 0 && round < 5) s.cash += R.fund * (s.fundCut || 1);
    s.maxX = R.maxX;
    s.fundCut = 1;
    log.cards++; sec(SECS.card); log.roundStart[round] = log.secs;
    let daysLeft = R.days, misses = 0, ipoPaid = false;
    for (;;) {
      log.phases++;
      let acted = 0;
      for (let guard = 0; guard < 60; guard++) {
        if (round === 5 && !s.armed && helipadOf(s) && s.pens.length >= 6 && walkCells(s) >= 40) { s.armed = true; s.sinceArmed = 0; s.grade = securityGrade(s); s.attackAt = 3 + s.grade; }
        let t = bot(s, R.target, memo);
        if (!t && s.cash >= 20 && (s.sold || 0) < 2 && (s.value < R.target || round === 5) && !breaches(s).length) {
          const dW = costMaps(s, 'walk', null).dist;
          if (!penSpots(s, 3, dW, dW).length) t = sellWorstPen(s);
        }
        if (!t) break;
        if (s.armed && (s.sinceArmed >= s.attackAt || daysLeft <= 1)) { how = 'mid-plan'; sec(4); break outer; }   // the part is in the hand
        if (process.env.TRACE && seed === Number(process.env.TSEED || 1) && who === process.env.TRACE) console.log(`  r${round} +${(t.cost).toFixed(1)} cash ${t.state.cash.toFixed(0)} value ${s.value.toFixed(0)}->${t.value.toFixed(0)} pens ${t.state.pens.length} blds ${t.state.blds.map(b => b.type[0] + (b.armoury ? 'A' : '')).join('')}`);
        s = t.state; acted++; log.placements++; sec(SECS[who].place);
        if (s.armed) s.sinceArmed++;
        if (round === 5 && !ipoPaid && helipadOf(s)) { s.cash += R.fund; ipoPaid = true; }
      }
      evalPark(s);
      if (round === 5) log.ipoPhases++;
      if (!acted && (s.value < R.target || breaches(s).length)) { log.stuck++; if (round === 5) log.ipoStuck++; if (!penSpots(s, 4, costMaps(s, 'walk', null).dist, costMaps(s, 'walk', null).dist).length) log.noSpot++; }
      const day = runDay(s, log, r); sec(SECS.day);
      if (process.env.TRACE && seed === Number(process.env.TSEED || 1) && who === process.env.TRACE) console.log(`r${round} day: value ${day.value.toFixed(0)}/${R.target} ok ${day.ok} cash ${s.cash.toFixed(0)} breaches ${breaches(s)} acted ${acted}`);
      if (round === 5) { if (--daysLeft <= 0) { log.roundEnd[round] = { value: day.value, cash: s.cash, miss: day.value >= R.target ? 0 : 1 }; break; } continue; }
      if (day.value >= R.target && day.ok) { log.roundEnd[round] = { value: day.value, cash: s.cash, miss: misses }; break; }
      if (--daysLeft <= 0) {
        misses++; if (round < 5) log.bridges++;
        if (misses >= 2) { s.fundCut = 0.5; log.roundEnd[round] = { value: day.value, cash: s.cash, miss: misses }; break; }
        s.cash += 15; daysLeft = 2; s.fundCut = 0.8;
      }
    }
  }
  sec(log.sirens * SECS.siren);
  evalPark(s);
  return { s, log, how, night: night(s), value: s.value, minutes: log.secs / 60 };
}

// ---------- output ----------
const q = (arr, p) => { const a = arr.filter(Number.isFinite).sort((x, y) => x - y); if (!a.length) return NaN; return a[Math.min(a.length - 1, Math.floor(p * a.length))]; };
const f0 = x => (Number.isFinite(x) ? x.toFixed(0) : 'none'), f1 = x => (Number.isFinite(x) ? x.toFixed(1) : 'none'), f2 = x => (Number.isFinite(x) ? x.toFixed(2) : 'none');
const spread = (arr, f = f0) => `${f(q(arr, 0.1))} / ${f(q(arr, 0.5))} / ${f(q(arr, 0.9))}`;
const pct = (n, d) => (d ? (100 * n / d).toFixed(0) + '%' : 'n/a');
function drawPark(s) {
  const rows = [];
  for (let y = 0; y < H; y++) {
    let row = '';
    for (let x = 0; x < W; x++) {
      const i = idx(x, y), k = s.kind[i];
      if (k === WALK) row += '='; else if (k === LANE) row += '-'; else if (k === UNDER) row += '+';
      else if (k === PEN) row += SPECIES[s.pens[s.obj[i]].sp].ch;
      else if (k === BLD) { const b = s.blds[s.obj[i] - 1000]; row += { vc: 'V', lab: 'L', yard: 'Y', station: b.armoury ? 'A' : 'S', seat: 'C', helipad: 'H' }[b.type]; }
      else row += s.terrain[i] === 2 ? '~' : s.terrain[i] === 1 ? '^' : '.';
    }
    rows.push(row);
  }
  return rows;
}
function savePark(dir, name, res) {
  const s = res.s, cells = k => { const out = []; for (let i = 0; i < N; i++) if (k(s.kind[i])) out.push([X(i), Y(i)]); return out; };
  const json = {
    note: 'A park built by the scripted player "' + name + '" on seed ' + s.seed + ', as it stood when the attack came. A source for the prebuilt test parks.',
    w: W, h: H, cellMetresAtNight: CELL_M, value: +s.value.toFixed(1), attack: res.how, securityGrade: s.grade,
    terrain: Array.from({ length: H }, (_, y) => Array.from({ length: W }, (_, x) => '.^~'[s.terrain[idx(x, y)]]).join('')),
    pens: s.pens.map(p => ({ species: p.sp, x: p.x, y: p.y, side: p.side, fence: p.fence, stars: p.stars, view: [X(p.view), Y(p.view)], gate: p.gate >= 0 ? [X(p.gate), Y(p.gate)] : null })),
    buildings: s.blds.map(b => ({ type: b.type, x: b.x, y: b.y, armoury: b.armoury, weapons: b.weapons, door: b.door >= 0 ? [X(b.door), Y(b.door)] : null })),
    path: cells(k => k === WALK), lane: cells(k => k === LANE), underpass: cells(k => k === UNDER),
    night: res.night && { tasks: res.night.after.order.map(c => [X(c), Y(c)]), metres: res.night.after.metres, levers: res.night.levers },
  };
  writeFileSync(join(dir, name + '.json'), JSON.stringify(json, null, 1));
  writeFileSync(join(dir, name + '.txt'), drawPark(s).join('\n') + '\n\n= path  - lane  + underpass  V visitor center  L lab  Y keeper yard  S station  A armoury  C control room  H assembly point\npens: g gallimimus t triceratops s stegosaurus D diplodocus c compy d dilophosaurus r velociraptor T tyrannosaur   ~ river  ^ ridge\n');
}

const t0 = Date.now();
const here = dirname(fileURLToPath(import.meta.url)), parksDir = join(here, 'parks');
mkdirSync(parksDir, { recursive: true });
const names = ['advisor', 'money', 'careful'];
const all = {};
for (const who of names) { all[who] = []; for (let seed = 1; seed <= SEEDS; seed++) { const res = play(seed, who); if (seed === 1 && GOALS === 1) savePark(parksDir, who, res); all[who].push(res); } }

const out = [];
const P = s => out.push(s);
P(`Dinopark design E, sim.mjs: ${SEEDS} seeds x 3 scripted players. Spreads are 10th / median / 90th percentile.${GOALS !== 1 ? ' GOALS x' + GOALS : ''}`);
P('Round goals, $M: ' + ROUNDS.map(r => `${r.name} ${r.target}`).join(', '));
P(`Seconds per action are guesses (place ${SECS.advisor.place}/${SECS.money.place}/${SECS.careful.place} s, day ${SECS.day} s, card ${SECS.card} s, siren ${SECS.siren} s); counts of actions are measured.`);
P('');
P('THE DAY                              advisor-only        money-only          careful');
const row = (label, fn) => P(label.padEnd(37) + names.map(w => String(fn(all[w], w)).padEnd(20)).join(''));
row('reached the attack', a => pct(a.length, SEEDS));
row('  attack came mid-plan', a => pct(a.filter(x => x.how === 'mid-plan').length, a.length));
row('  attack came at the bell', a => pct(a.filter(x => x.how === 'bell').length, a.length));
row('minutes of play at the attack', a => spread(a.map(x => x.minutes)));
row('placements made', a => spread(a.map(x => x.log.placements)));
row('days played', a => spread(a.map(x => x.log.days)));
row('minute Series A began (star 2)', a => f1(q(a.map(x => x.log.roundStart[1] / 60), 0.5)));
row('minute Series B began (star 3)', a => f1(q(a.map(x => x.log.roundStart[2] / 60), 0.5)));
row('minute the Licence round began', a => f1(q(a.map(x => x.log.roundStart[3] / 60), 0.5)));
row('park value at the attack, $M', a => spread(a.map(x => x.value)));
row('  as a share of the IPO goal', a => spread(a.map(x => x.value / ROUNDS[5].target), f2));
row('pens', a => spread(a.map(x => x.s.pens.length)));
row('pens at three stars', a => pct(a.reduce((n, x) => n + x.s.pens.filter(p => p.stars === 3).length, 0), a.reduce((n, x) => n + x.s.pens.length, 0)));
row('pens not kept (under two stars)', a => pct(a.reduce((n, x) => n + x.s.pens.filter(p => p.stars < 2).length, 0), a.reduce((n, x) => n + x.s.pens.length, 0)));
row('rounds missed before the IPO round', a => f2(a.reduce((n, x) => n + x.log.bridges, 0) / a.length));
row('games with no round missed', a => pct(a.filter(x => x.log.bridges === 0).length, a.length));
row('build phases with no sensible move', a => pct(a.reduce((n, x) => n + x.log.stuck, 0), a.reduce((n, x) => n + x.log.phases, 0)));
row('  because no pen fits anywhere', a => pct(a.reduce((n, x) => n + x.log.noSpot, 0), a.reduce((n, x) => n + x.log.phases, 0)));
row('  because the money ran out', a => pct(a.reduce((n, x) => n + x.log.stuck - x.log.noSpot, 0), a.reduce((n, x) => n + x.log.phases, 0)));
row('games with such a phase', a => pct(a.filter(x => x.log.stuck > 0).length, a.length));
row('games: a pen sold to fit a required building', a => pct(a.filter(x => x.s.soldForReg).length, a.length));
row('games: a pen sold to re-plan a full site', a => pct(a.filter(x => (x.s.sold || 0) > (x.s.soldForReg || 0)).length, a.length));
row('daytime breakouts per game', a => f1(a.reduce((n, x) => n + x.log.sirens, 0) / a.length));
row('  steps the team walked to one', a => f0(q(a.flatMap(x => x.log.respSteps), 0.5)));
row('security grade (0 to 4)', a => f1(a.reduce((n, x) => n + x.s.grade, 0) / a.length));
row('placements the animals waited', a => spread(a.filter(x => x.s.armed).map(x => x.s.attackAt)));
P('');
P('THE NIGHT THE PARK BECOMES           advisor-only        money-only          careful');
const nn = a => a.map(x => x.night).filter(Boolean);
row('parks with a night to measure', a => pct(nn(a).length, a.length));
row('path cells / lane cells', a => f0(q(a.map(x => walkCells(x.s)), 0.5)) + ' / ' + f0(q(a.map(x => laneCells(x.s)), 0.5)));
row('stations / armouries', a => f1(nn(a).reduce((n, x) => n + x.stations, 0) / nn(a).length) + ' / ' + f1(nn(a).reduce((n, x) => n + x.armouries, 0) / nn(a).length));
row('hunter pens / of them out', a => f1(nn(a).reduce((n, x) => n + x.hunterPens, 0) / nn(a).length) + ' / ' + f1(nn(a).reduce((n, x) => n + x.loose, 0) / nn(a).length));
row('control room to nearest station, m', a => spread(nn(a).map(x => x.seatToStation)));
row('control room to nearest armoury, m', a => spread(nn(a).map(x => x.seatToArmoury)));
row('control room to the headline, m', a => spread(nn(a).map(x => x.seatToHeadline)));
row('control room to assembly point, m', a => spread(nn(a).map(x => x.direct)));
row('farthest from a refuge, m: before', a => spread(nn(a).map(x => x.before.gapM)));
row('farthest from a refuge, m: after', a => spread(nn(a).map(x => x.after.gapM)));
row('share of the walk unlit: after', a => spread(nn(a).map(x => x.after.dk), f2));
row('tasks: before / after', a => f0(q(nn(a).map(x => x.before.tasks), 0.5)) + ' / ' + spread(nn(a).map(x => x.after.tasks)));
row('walk, m: before', a => spread(nn(a).map(x => x.before.metres)));
row('walk, m: after', a => spread(nn(a).map(x => x.after.metres)));
row('  in the band 1500 to 2100 m', a => pct(nn(a).filter(x => x.after.metres >= NIGHT.lmin && x.after.metres <= NIGHT.lmax).length, nn(a).length));
row('night minutes: before', a => spread(nn(a).map(x => x.minBefore)));
row('night minutes: after', a => spread(nn(a).map(x => x.minAfter)));
row('pens the walk passes: before', a => pct(nn(a).reduce((n, x) => n + x.before.passed, 0), nn(a).length));
row('pens the walk passes: after', a => pct(nn(a).reduce((n, x) => n + x.after.passed, 0), nn(a).length));
row('danger 1 to 5: before', a => spread(nn(a).map(x => x.before.danger), f1));
row('danger: long walk, before levers', a => spread(nn(a).map(x => x.routed.danger), f1));
row('danger 1 to 5: after', a => spread(nn(a).map(x => x.after.danger), f1));
row('  in the band 2.6 to 3.4', a => pct(nn(a).filter(x => x.after.danger >= NIGHT.dmin - 1e-9 && x.after.danger <= NIGHT.dmax + 1e-9).length, nn(a).length));
const leverNames = ['dark refuges', 'a rifle at the first station', 'fed hunters', 'a breakage at the keeper yard', 'the big one stalks from the first relay', 'a second pack is let out'];
for (const l of leverNames) row('  lever: ' + l.slice(0, 27), a => pct(nn(a).filter(x => x.levers.includes(l)).length, nn(a).length));
if (process.env.DEBUG) {
  P('');
  P('PER ROUND (debug): missed at least once / median value at the round\'s end / median cash');
  for (let k = 0; k < ROUNDS.length; k++) row(`  ${ROUNDS[k].name} (goal ${ROUNDS[k].target})`, a => { const e = a.map(x => x.log.roundEnd[k]).filter(Boolean); return e.length ? `${pct(e.filter(x => x.miss > 0).length, e.length)} / ${f0(q(e.map(x => x.value), 0.5))} / ${f0(q(e.map(x => x.cash), 0.5))}` : '-'; });
}
P('');
P(`ran in ${((Date.now() - t0) / 1000).toFixed(1)} s; seed 1's three parks are in ./parks/`);
console.log(out.join('\n'));
if (GOALS === 1 && SEEDS >= 200 && !process.env.DEBUG) writeFileSync(join(here, 'sim-output.txt'), out.join('\n') + '\n');
