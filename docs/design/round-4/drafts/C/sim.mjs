// sim.mjs, seat C, design round 4 (2026-12-19): rounds 4 to 6 as a drive, a hunt and a ride, stocked with eggs or
// a hatchery, with the themed viewing tower, played on the scripted players' parks at the end of round 3
// (../../research/parks/), seeds 1 to 20. Rules: design.md section 3. About 20 s, one process.
//   node sim.mjs              the table, then one first-timer's rounds 4 to 6
//   node sim.mjs --parks      also one line per park (where its raptors live, its night)
//   node sim.mjs --dist       also each seed's best day by each deadline (b: breached that round)
//   node sim.mjs --log follower-3 [--eggs]   one park's log and map ("firstTimer-3", "pensOnly-3" also work)
//   --a4 --a5 --a6 --g4 --p4 --perLM --rmin --maxL --cols   try another value of that rule's number
// Stand-alone: Node's fs and the research's night proxy only. Every constant in C is labelled; "guess" means mine.
import { readFileSync } from 'node:fs'
import { nightOf } from '../../research/night/proxy.mjs'

const here = (p) => new URL(p, import.meta.url)
const RJ = JSON.parse(readFileSync(here('../../research/data/rounds.json'), 'utf8'))
const SP = RJ.species.rows
const STAR_SHARE = RJ.stars.starShare.value // [0, .4, .7, 1] (04)
const NOVELTY = RJ.stars.novelty.value // [1, .5, .25] (04)
const LAY = RJ.penCost.lay
const TICKET = RJ.day.ticketM // $0.012M a guest a day

// ------------------------------------------------------------------ the rules' numbers
const flag = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? Number(process.argv[i + 1]) : d }
const C = {
  cols: flag("--cols", 40), // guess: 06 rule 7, the site grows ten columns east (design.md section 10 says what the sim measured)
  maxX: { 4: 29, 5: 33, 6: flag("--cols", 40) - 1 }, // guess: round 4's parcel holds a raptor ground, 5's a tyrannosaur, 6's a ride ground and the Ice Age
  ask: { 4: flag('--a4', 1100), 5: flag('--a5', 1625), 6: flag('--a6', 1950) }, // round 4 kept; 5 and 6 guesses tuned by this sim (today 1330, 1500)
  days: { 4: 3, 5: 2, 6: 3 }, // ROUNDS, kept
  grant: { 4: flag('--g4', 50), 5: 45, 6: 45 }, // round 4 guess (was 40); 5 and 6 kept
  clutch: 12, // guess: round 4's letter brings a crate of raptor eggs that only a ground takes (06: "the first raptors arrive as a pack for it")
  penAge: { 4: flag('--p4', 0.65), 5: 0.6, 6: 0.5 }, // guess: every pen, old or new, draws this share from the rival's letter on
  ground: { width: 5, minL: 6, raptorMinL: flag('--rmin', 9), maxL: flag('--maxL', 11), perLM: flag('--perLM', 0.5) }, // guess: a strip 5 across, its track down the middle, $0.5M a cell of length (the sim cut it from 0.8)
  room: { velociraptor: 2.5, gallimimus: 2, stegosaurus: 1, triceratops: 1, diplodocus: 0.5 }, // heads a cell of length, guess (raptors: 4 cells a pair, need.md's roomy spacing)
  drive: { velociraptor: 24, gallimimus: 8, stegosaurus: 16, triceratops: 18, diplodocus: 30 }, // guests a head at 3 stars, guess
  ride: { gallimimus: 24, stegosaurus: 45, triceratops: 50, diplodocus: 110 }, // guests a tame head, guess
  tameDays: { gallimimus: 1, stegosaurus: 2, triceratops: 2, diplodocus: 3 }, // guess
  egg: { velociraptor: 1.5, gallimimus: 0.6, stegosaurus: 1.2, triceratops: 1.5, diplodocus: 3.0 }, // $M at round 4's opening, guess
  ownPush: 0.005, // guess: each egg you buy raises that kind's price by this share, for good
  rivals: { lo: -0.02, hi: 0.08, noise: 0.03 }, // guess: the rivals' daily push on every egg price; the seed draws its trend in [lo, hi]
  hatchery: { priceM: 10, upkeepM: 0.4, perDay: 1, sellShare: 0.5 }, // guess
  lodge: { priceM: 8, upkeepM: 0.4, guestsPerPermit: 120, headsPerPermit: 4, feeM: 1.0, maxPermits: 3, keep: 22, certifyM: 4 }, // guess; keep: the lodge shoots only over a stock of 22, the night's floor (rule 7)
  stable: { priceM: 8, upkeepM: 0.4 }, // guess
  tower: { priceM: 4, bonus: 0.25, cells: 3, kinds: 3 }, // price a guess; bonus, cells and kinds are today's scene rule (SCENE_BONUS, STARS.sceneCells, SCENE_SPECIES)
  bill: 3, // $M, a breakout's mean bill (DAY: $1M + $0.15M a step, at most $6M)
  groundMenace: 0.25, // guess: a head on open ground breaks out at this share of its species' menace
}

const BUILD = { yard: 6, station: 8, control: 4, shelter: 6, weapon: 1, certify: 8 } // FB_BUILDING, ARMOURY ($M)
const UPKEEP = { yard: 0.4, station: 0.4, armoury: 0.4, hatchery: C.hatchery.upkeepM, lodge: C.lodge.upkeepM, stable: C.stable.upkeepM }
const W = C.cols, H = 20
const RAPTORS = new Set(Object.keys(SP).filter((sp) => SP[sp].raptor)) // the data's raptors: velociraptors only
const PLANT = ['gallimimus', 'stegosaurus', 'triceratops', 'diplodocus']
// the marks a tower counts: era and diet from the data's tags; size by R145 (large, and colossal which is also large; no small)
const MARKS = Object.fromEntries(Object.entries(SP).map(([sp, row]) => [sp, [...row.tags.filter((t) => ['cretaceous', 'jurassic', 'hunter', 'grazer'].includes(t)),
  ...(['stegosaurus', 'triceratops', 'diplodocus', 'tyrannosaurus'].includes(sp) ? ['large'] : []), ...(['diplodocus', 'tyrannosaurus'].includes(sp) ? ['colossal'] : [])]]))

// ------------------------------------------------------------------ small tools
function rngOf(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }
const id = (x, y) => y * W + x
const xy = (c) => [c % W, Math.floor(c / W)]
const inside = (x, y) => x >= 0 && y >= 0 && x < W && y < H
const sum = (xs, f = (x) => x) => xs.reduce((s, x) => s + f(x), 0)
const median = (xs) => { if (!xs.length) return NaN; const s = [...xs].sort((a, b) => a - b); return s[Math.floor((s.length - 1) / 2)] }
const pct = (xs, q) => { const s = [...xs].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(q * s.length))] }
const N8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]
const N4 = N8.slice(0, 4)

// ------------------------------------------------------------------ the park as the sim holds it
function parkOf(file) {
  const src = JSON.parse(readFileSync(here(`../../research/parks/${file}.json`), 'utf8'))
  const e = src.end3
  const terr = new Array(W * H).fill('.'), use = new Array(W * H).fill(null)
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const ch = x < 30 ? e.map[y][x] : e.map[y][24 + ((x - 30) % 6)] // columns 30 on repeat parcel 6's terrain (guess)
    if ('.f~^'.includes(ch)) terr[id(x, y)] = ch
    else if (ch === '=') use[id(x, y)] = 'path'
    else if (ch === '-') use[id(x, y)] = 'lane'
    else if (ch === '+') use[id(x, y)] = 'both'
    else if ('GSTDFRX'.includes(ch)) use[id(x, y)] = 'pen'
    else use[id(x, y)] = 'bld'
  }
  const pens = e.pens.map((p) => ({ species: p.species, x: p.x, y: p.y, side: p.side, fence: p.fence, base: p.guests, heads: p.heads, kept: p.kept, front: xy(p.front), back: xy(p.back), out: p.outAtNight, isNew: false }))
  const buildings = e.buildings.map((b) => ({ kind: b.kind, x: b.x, y: b.y, armoury: false, weapons: 0 }))
  return {
    name: src.name, seed: src.source.seed, player: src.source.player, terr, use, pens, buildings, grounds: [], plots: [], towers: [],
    cash: e.cashM, day: e.day, grantShare: e.grantPaidM / 40, record: {}, misses: 0, openTo: C.maxX[4],
    market: 1, own: {}, log: [], spent: { eggs: 0, hatchery: 0 }, eggsBought: 0, eggsBred: 0, hunted: 0, sold: 0,
  }
}

const isFree = (P, c) => P.use[c] === null && (P.terr[c] === '.' || P.terr[c] === 'f')
const center = (b) => [b.x + 1, b.y + 1]
const works = (P) => [...P.buildings.filter((b) => ['yard', 'station', 'control', 'lab'].includes(b.kind)).map(center),
  ...P.grounds.filter((g) => g.hatchery).map((g) => [g.hatchery.x + 1, g.hatchery.y + 1])]

/** Breadth-first steps from a cell to the nearest cell passing `goal`, through cells passing `pass`. Returns the route. */
function route(P, from, goal, pass) {
  const start = id(...from)
  if (!inside(...from)) return null
  const prev = new Map([[start, -1]]), q = [start]
  for (let i = 0; i < q.length; i++) {
    const c = q[i]
    if (goal(c) && c !== start) { const r = []; for (let k = c; k !== -1; k = prev.get(k)) r.push(k); return r.reverse() }
    if (goal(c) && c === start) return [start]
    const [x, y] = xy(c)
    for (const [dx, dy] of N4) {
      const nx = x + dx, ny = y + dy
      if (!inside(nx, ny)) continue
      const n = id(nx, ny)
      if (prev.has(n) || !(pass(n) || goal(n))) continue
      prev.set(n, c); q.push(n)
    }
  }
  return null
}
/** The same search run once from every goal cell: `routeIn(f, from)` then gives route(P, from, goal, pass) without a new search. */
function field(P, goal, pass) {
  const dist = new Int32Array(W * H).fill(-1), prev = new Int32Array(W * H).fill(-1), q = []
  for (let c = 0; c < W * H; c++) if (goal(c)) { dist[c] = 0; q.push(c) }
  for (let i = 0; i < q.length; i++) {
    const c = q[i], [x, y] = xy(c)
    for (const [dx, dy] of N4) {
      const nx = x + dx, ny = y + dy
      if (!inside(nx, ny)) continue
      const n = id(nx, ny)
      if (dist[n] >= 0 || !pass(n)) continue
      dist[n] = dist[c] + 1; prev[n] = c; q.push(n)
    }
  }
  return { dist, prev }
}
function routeIn(f, from) {
  if (!inside(...from)) return null
  const s = id(...from)
  let at = s
  if (f.dist[s] < 0) {
    const [x, y] = from
    const ns = N4.map(([dx, dy]) => [x + dx, y + dy]).filter((q) => inside(...q)).map((q) => id(...q)).filter((n) => f.dist[n] >= 0)
    if (!ns.length) return null
    at = ns.sort((a, b) => f.dist[a] - f.dist[b])[0]
  } else if (f.dist[s] === 0) return [s]
  const r = at === s ? [] : [s]
  for (let c = at; c !== -1; c = f.prev[c]) r.push(c)
  return r
}
const onWay = (P, c, kinds) => kinds.includes(P.use[c])
const passOpen = (P) => (c) => P.terr[c] !== '^' && (P.use[c] === null || ['path', 'lane', 'both'].includes(P.use[c]))

/** Lay a guest path from a cell to the nearest path; return its price. */
function layPath(P, from) {
  const r = route(P, from, (c) => onWay(P, c, ['path', 'both']), passOpen(P))
  if (!r) return 2
  let m = 0
  for (const c of r) {
    if (P.use[c] === 'path' || P.use[c] === 'both') continue
    if (P.use[c] === 'lane') { P.use[c] = 'both'; m += LAY.underpass } else { m += LAY.path[P.terr[c] === '~' ? 'water' : P.terr[c] === 'f' ? 'forest' : 'open']; P.use[c] = 'path' }
  }
  return m
}
/** Lay a keeper lane from a back gate to the nearest lane; return its price. */
function layLane(P, from) {
  if (!inside(...from)) return 0
  const r = route(P, from, (c) => onWay(P, c, ['lane', 'both']), passOpen(P))
  if (!r) return 0
  let m = 0
  for (const c of r) {
    if (P.use[c] === 'lane' || P.use[c] === 'both') continue
    if (P.use[c] === 'path') { P.use[c] = 'both'; m += LAY.underpass } else { m += LAY.lane[P.terr[c] === '~' ? 'water' : P.terr[c] === 'f' ? 'forest' : 'open']; P.use[c] = 'lane' }
  }
  return m
}
/** Lane steps from a back gate to a keeper yard or the lab (04 rule 4). */
function keeperSteps(P, from) {
  const yards = new Set()
  for (const b of P.buildings) if (b.kind === 'yard' || b.kind === 'lab') for (let dx = 0; dx < 2; dx++) for (let dy = 0; dy < 2; dy++) yards.add(id(b.x + dx, b.y + dy))
  const r = route(P, from, (c) => yards.has(c), passOpen(P))
  return r ? r.length - 1 : 99
}
const spoiled = (P, at) => works(P).some(([wx, wy]) => Math.max(Math.abs(wx - 0.5 - at[0]), Math.abs(wy - 0.5 - at[1])) <= 2.5) ||
  [...Array(25).keys()].some((k) => { const x = at[0] + (k % 5) - 2, y = at[1] + Math.floor(k / 5) - 2; return inside(x, y) && P.use[id(x, y)] === 'lane' })

// ------------------------------------------------------------------ grounds
function stripCells(x0, y0, dir, L) {
  const cells = [], track = []
  for (let a = 0; a < L; a++) for (let b = 0; b < C.ground.width; b++) {
    const [x, y] = dir === 'EW' ? [x0 + a, y0 + b] : [x0 + b, y0 + a]
    cells.push([x, y]); if (b === 2) track.push([x, y])
  }
  return { cells, track }
}
function fitsArea(P, cells, maxX) {
  for (const [x, y] of cells) { if (!inside(x, y) || x > maxX || !isFree(P, id(x, y))) return false }
  const set = new Set(cells.map(([x, y]) => id(x, y)))
  for (const [x, y] of cells) for (const [dx, dy] of N8) {
    const nx = x + dx, ny = y + dy
    if (!inside(nx, ny) || set.has(id(nx, ny))) continue
    const u = P.use[id(nx, ny)]
    if (u === 'pen' || u === 'ground' || u === 'track') return false
  }
  return true
}
/** Every strip a ground could take, with the stars and price it would have. */
function groundSpots(P, species, Ls) {
  const out = []
  const reach = SP[species].reach
  // s.7: every cell of the track must be within a station's 10 cells, built or buildable (the hand shows it red otherwise)
  const cover = [...P.buildings.filter((b) => b.kind === 'station').map((b) => ({ c: center(b), built: true })), ...boxSpots(P, () => 0).map((b) => ({ c: [b.x + 1, b.y + 1], x: b.x, y: b.y }))]
  const pathF = field(P, (c) => onWay(P, c, ['path', 'both']), passOpen(P)), laneF = field(P, (c) => onWay(P, c, ['lane', 'both']), passOpen(P))
  const yards = new Set(); for (const b of P.buildings) if (b.kind === 'yard' || b.kind === 'lab') for (let dx = 0; dx < 2; dx++) for (let dy = 0; dy < 2; dy++) yards.add(id(b.x + dx, b.y + dy))
  const yardF = field(P, (c) => yards.has(c), passOpen(P))
  for (const dir of ['EW', 'NS']) for (const L of Ls) for (let y0 = 0; y0 < H; y0++) for (let x0 = 0; x0 < W; x0++) {
    const { cells, track } = stripCells(x0, y0, dir, L)
    if (!fitsArea(P, cells, P.openTo)) continue
    const ends = [track[0], track[track.length - 1]]
    const outside = (end, k) => dir === 'EW' ? [end[0] + (k ? 1 : -1), end[1]] : [end[0], end[1] + (k ? 1 : -1)]
    if (!inside(...outside(ends[0], 0)) || !inside(...outside(ends[1], 1))) continue
    const inStrip = (q) => q.built ? false : cells.some(([x, y]) => x >= q.x - 0 && x <= q.x + 1 && y >= q.y && y <= q.y + 1)
    if (!track.every(([x, y]) => cover.some((q) => !inStrip(q) && Math.hypot(q.c[0] - x - 0.5, q.c[1] - y - 0.5) <= 10))) continue
    const stationM = track.every(([x, y]) => cover.some((q) => q.built && Math.hypot(q.c[0] - x - 0.5, q.c[1] - y - 0.5) <= 10)) ? 0 : BUILD.station
    const price = (r, lay) => (r ? sum(r, (c) => (P.use[c] ? 0 : lay[P.terr[c] === '~' ? 'water' : P.terr[c] === 'f' ? 'forest' : 'open'])) : 99)
    if (!gateBox(P, cells, ends[0]) && !gateBox(P, cells, ends[1])) continue
    const routes = ends.map((end, k) => routeIn(pathF, outside(end, k)))
    const dists = routes.map((r) => (r ? price(r, LAY.path) : 99))
    const k = dists[0] <= dists[1] ? 0 : 1
    if (dists[k] >= 99) continue
    const laneR = routeIn(laneF, outside(ends[1 - k], 1 - k))
    const front = ends[k], back = ends[1 - k], backOut = outside(back, 1 - k), frontOut = outside(front, k)
    const yr = inside(...backOut) ? routeIn(yardF, backOut) : null
    const steps = yr ? yr.length - 1 : 99
    const kept = steps <= reach, unspoilt = !spoiled(P, front)
    if (!gateBox(P, cells, front)) continue
    out.push({ dir, L, x0, y0, cells, track, front, back, frontOut, backOut, waysM: dists[k] + price(laneR, LAY.lane), stationM, kept, unspoilt, steps })
  }
  return out
}
function placeGround(P, species, spot, why) {
  const price = spot.L * C.ground.perLM
  for (const [x, y] of spot.cells) P.use[id(x, y)] = 'ground'
  for (const [x, y] of spot.track) P.use[id(x, y)] = 'track'
  const pathM = layPath(P, spot.frontOut) + layLane(P, spot.backOut)
  const g = { species, ...spot, heads: 0, crates: 0, ages: [], lodge: null, stable: null, hatchery: null, nth: P.grounds.filter((h) => h.species === species).length, day: P.day }
  P.grounds.push(g)
  P.cash -= price + pathM
  note(P, `ground: ${species}, ${spot.L} long, ${spot.dir === 'EW' ? 'east-west' : 'north-south'} at column ${spot.x0} row ${spot.y0} (${why}), $${(price + pathM).toFixed(1)}M`)
  return g
}
const roomOf = (g) => Math.floor(C.room[g.species] * g.L)
function starsOf(P, g) { return 1 + (g.kept ? 1 : 0) + (g.unspoilt ? 1 : 0) }
function refreshGround(P, g) {
  g.kept = keeperSteps(P, g.backOut) <= SP[g.species].reach
  g.unspoilt = !spoiled(P, g.front)
}
function groundGuests(P, g) {
  const share = STAR_SHARE[starsOf(P, g)] * NOVELTY[Math.min(2, g.nth)] * towerBonus(P, g.front, g.species)
  const room = roomOf(g)
  const tame = g.stable ? g.ages.filter((a) => a >= C.tameDays[g.species]).length : 0
  const counted = Math.min(g.heads, room)
  const t = Math.min(tame, counted)
  const drive = (counted - t) * C.drive[g.species] + t * (C.ride[g.species] ?? 0)
  const hunt = g.lodge ? C.lodge.guestsPerPermit * Math.min(g.lodge.permits, Math.floor(g.heads / C.lodge.headsPerPermit)) : 0
  return { drive: drive * share, hunt: hunt * share }
}
/** A 2 by 2 building against a ground's front or back fence. */
function besideGate(P, g, end) {
  const best = gateBox(P, g.cells, end === 'front' ? g.front : g.back)
  if (best) for (let dx = 0; dx < 2; dx++) for (let dy = 0; dy < 2; dy++) P.use[id(best.x + dx, best.y + dy)] = 'bld'
  return best
}
/** The nearest free 2 by 2 touching a strip's cells within 3 of one gate, or null. */
function gateBox(P, strip, [ex, ey]) {
  const near = new Set(strip.filter(([gx, gy]) => Math.max(Math.abs(gx - ex), Math.abs(gy - ey)) <= 3).map(([x, y]) => id(x, y)))
  const mine = new Set(strip.map(([x, y]) => id(x, y)))
  let best = null
  for (let x = ex - 5; x <= ex + 4; x++) for (let y = ey - 5; y <= ey + 4; y++) {
    const cells = [[x, y], [x + 1, y], [x, y + 1], [x + 1, y + 1]]
    if (!cells.every(([cx, cy]) => inside(cx, cy) && cx <= P.openTo && isFree(P, id(cx, cy)) && !mine.has(id(cx, cy)))) continue
    const touches = cells.some(([cx, cy]) => N4.some(([dx, dy]) => near.has(id(cx + dx, cy + dy))))
    if (!touches) continue
    const d = Math.abs(x + 0.5 - ex) + Math.abs(y + 0.5 - ey)
    if (!best || d < best.d) best = { x, y, d }
  }
  return best
}

// ------------------------------------------------------------------ buildings and pens
function boxSpots(P, score) {
  const out = []
  for (let y = 0; y < H - 1; y++) for (let x = 0; x < W - 1; x++) {
    if (x + 1 > P.openTo) continue
    const cs = [id(x, y), id(x + 1, y), id(x, y + 1), id(x + 1, y + 1)]
    if (!cs.every((c) => P.use[c] === null && P.terr[c] === '.')) continue
    const s = score(x, y)
    if (s !== null) out.push({ x, y, s })
  }
  return out.sort((a, b) => b.s - a.s)
}
function frontsOf(P) { return [...P.pens.map((p) => p.front), ...P.grounds.map((g) => g.front)] }
const spoils = (P, x, y) => frontsOf(P).some(([fx, fy]) => Math.max(Math.abs(fx - x - 0.5), Math.abs(fy - y - 0.5)) <= 2.5)
function build(P, kind, x, y, extra = {}) {
  for (let dx = 0; dx < 2; dx++) for (let dy = 0; dy < 2; dy++) P.use[id(x + dx, y + dy)] = 'bld'
  const b = { kind, x, y, armoury: false, weapons: 0, ...extra }
  P.buildings.push(b)
  P.cash -= BUILD[kind] ?? 0
  return b
}
const pathCells = (P) => { const out = []; for (let c = 0; c < W * H; c++) if (P.use[c] === 'path' || P.use[c] === 'both') out.push(xy(c)); for (const g of P.grounds) out.push(...g.track); return out }
const stationsOf = (P) => [...P.buildings.filter((b) => b.kind === 'station'), ...P.grounds.filter((g) => g.lodge).map((g) => g.lodge)]
function uncovered(P, r = 10) {
  const st = P.buildings.filter((b) => b.kind === 'station').map(center)
  return pathCells(P).filter(([x, y]) => !st.some(([sx, sy]) => Math.hypot(sx - x - 0.5, sy - y - 0.5) <= r))
}
function placeStations(P, r) {
  for (let k = 0; k < 8; k++) {
    const left = uncovered(P, r)
    if (!left.length) return
    const spots = boxSpots(P, (x, y) => { const n = left.filter(([px, py]) => Math.hypot(x + 1 - px - 0.5, y + 1 - py - 0.5) <= r).length; return n ? n - (spoils(P, x, y) ? 1000 : 0) : null })
    if (P.cash < BUILD.station) return
    if (!spots.length) { if (r >= 10 && sellPenFor(P, left)) continue; return }
    build(P, 'station', spots[0].x, spots[0].y)
    note(P, `station at column ${spots[0].x} row ${spots[0].y}`)
  }
  if (r < 10 && uncovered(P).length) placeStations(P, 10)
}
/** No free spot reaches a path cell: sell the old pen nearest it, as today's optimiser did on seed 8 (end6: a station where a pen stood). */
function sellPenFor(P, left) {
  const [cx, cy] = [sum(left, (c) => c[0]) / left.length, sum(left, (c) => c[1]) / left.length]
  const p = P.pens.filter((q) => q.species !== 'tyrannosaurus').sort((a, b) => Math.hypot(a.x + 1 - cx, a.y + 1 - cy) - Math.hypot(b.x + 1 - cx, b.y + 1 - cy))[0]
  if (!p || Math.hypot(p.x + 1 - cx, p.y + 1 - cy) > 10) return false
  for (let a = 0; a < p.side; a++) for (let b = 0; b < p.side; b++) P.use[id(p.x + a, p.y + b)] = null
  P.pens.splice(P.pens.indexOf(p), 1)
  P.cash += SP[p.species].sellM
  note(P, `sold the ${p.species} pen at column ${p.x} row ${p.y}: no station could reach the path there`)
  return true
}
function placeAct(P, persona) {
  placeStations(P, persona.stationR)
  if (!P.buildings.some((b) => b.kind === 'control')) {
    const vc = P.buildings.find((b) => b.kind === 'visitorCenter')
    const s = boxSpots(P, (x, y) => spoils(P, x, y) ? null : -Math.hypot(x - vc.x, y - vc.y))[0] ?? boxSpots(P, (x, y) => -Math.hypot(x - vc.x, y - vc.y))[0]
    build(P, 'control', s.x, s.y); note(P, `control room at column ${s.x} row ${s.y}`)
  }
  if (!P.buildings.some((b) => b.kind === 'shelter')) {
    const ctl = P.buildings.find((b) => b.kind === 'control')
    const s = boxSpots(P, (x, y) => { const d = Math.hypot(x - ctl.x, y - ctl.y); return d >= 10 ? d - (spoils(P, x, y) ? 50 : 0) : null })[0]
    if (s) { build(P, 'shelter', s.x, s.y); note(P, `shelter at column ${s.x} row ${s.y}`) }
  }
  placeStations(P, persona.stationR)
}
function breaches(P, r) {
  const out = []
  if (r < 4) return out
  const ctl = P.buildings.find((b) => b.kind === 'control'), sh = P.buildings.find((b) => b.kind === 'shelter')
  if (!ctl) out.push('s4')
  if (uncovered(P).length) out.push('s7')
  if (!sh || (ctl && Math.hypot(sh.x - ctl.x, sh.y - ctl.y) < 10)) out.push('s14')
  if (r >= 5) {
    const rex = P.pens.filter((p) => p.species === 'tyrannosaurus').length
    const held = sum(stationsOf(P).filter((s) => s.armoury), (s) => s.weapons)
    if (held < 3 * rex) out.push('s11')
  }
  return out
}
function penSpot(P, species) {
  const side = SP[species].side
  const cover = [...P.buildings.filter((b) => b.kind === 'station').map(center), ...boxSpots(P, () => 0).map((b) => [b.x + 1, b.y + 1])]
  const pathF = field(P, (c) => onWay(P, c, ['path', 'both']), passOpen(P))
  const yards = new Set(); for (const b of P.buildings) if (b.kind === 'yard' || b.kind === 'lab') for (let dx = 0; dx < 2; dx++) for (let dy = 0; dy < 2; dy++) yards.add(id(b.x + dx, b.y + dy))
  const yardF = field(P, (c) => yards.has(c), passOpen(P))
  let best = null
  for (let y0 = 0; y0 + side <= H; y0++) for (let x0 = 0; x0 + side <= W; x0++) {
    const cells = []; for (let a = 0; a < side; a++) for (let b = 0; b < side; b++) cells.push([x0 + a, y0 + b])
    if (!fitsArea(P, cells, P.openTo)) continue
    const mid = Math.floor(side / 2)
    const faces = [[[x0 + mid, y0 - 1], [x0 + mid, y0 + side]], [[x0 + mid, y0 + side], [x0 + mid, y0 - 1]], [[x0 - 1, y0 + mid], [x0 + side, y0 + mid]], [[x0 + side, y0 + mid], [x0 - 1, y0 + mid]]]
    for (const [front, back] of faces) {
      if (!inside(...front) || !inside(...back) || !isFree(P, id(...front)) && !onWay(P, id(...front), ['path', 'both'])) continue
      const r = routeIn(pathF, front)
      if (!r) continue
      if (!cover.some((q) => Math.hypot(q[0] - front[0] - 0.5, q[1] - front[1] - 0.5) <= 10)) continue
      const yr = routeIn(yardF, back)
      const kept = (yr ? yr.length - 1 : 99) <= SP[species].reach, unspoilt = !spoiled(P, front)
      const s = (kept ? 10 : 0) + (unspoilt ? 10 : 0) - r.length * 0.5
      if (!best || s > best.s) best = { x0, y0, cells, front, back, kept, unspoilt, s }
    }
  }
  return best
}
// ------------------------------------------------------------------ the themed viewing tower (today's scene, as the owner put it)
const viewers = (P) => [...P.pens.map((p) => ({ front: p.front, species: p.species })), ...P.grounds.map((g) => ({ front: g.front, species: g.species }))]
const near = (a, b) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1])) <= C.tower.cells
/** Kinds bearing a mark whose fronts a tower at `at` sees. */
const seenBy = (P, at, mark) => new Set(viewers(P).filter((v) => near(v.front, at) && MARKS[v.species].includes(mark)).map((v) => v.species))
function towerSpots(P) {
  const out = []
  for (const v of viewers(P)) for (const mark of MARKS[v.species]) {
    const kinds = seenBy(P, v.front, mark)
    if (kinds.size < C.tower.kinds) continue
    if (P.towers.some((t) => t.mark === mark && near(t.at, v.front))) continue // the same sights again: nobody climbs the stairs
    out.push({ at: v.front, mark, kinds: kinds.size, members: viewers(P).filter((w) => near(w.front, v.front) && MARKS[w.species].includes(mark)).length })
  }
  return out.sort((a, b) => b.members - a.members)
}
function towerBonus(P, front, species) {
  return 1 + C.tower.bonus * P.towers.filter((t) => MARKS[species].includes(t.mark) && near(t.at, front) && seenBy(P, t.at, t.mark).size >= C.tower.kinds).length
}
function buildTowers(P, persona) {
  if (persona.skipTower?.()) return
  for (let k = 0; k < 3; k++) {
    const t = towerSpots(P)[0]
    if (!t || P.cash < C.tower.priceM + persona.reserve) return
    P.towers.push(t); P.cash -= C.tower.priceM
    note(P, `tower (${t.mark}, ${t.kinds} kinds) at column ${t.at[0]} row ${t.at[1]}`)
  }
}
function penGuests(P, p, r) {
  return penGuestsBare(P, p, r) * towerBonus(P, p.front, p.species)
}
function penGuestsBare(P, p, r) {
  if (!p.isNew) return p.base * (C.penAge[r] ?? 1)
  const view = RJ.fences.rows[p.fence].view
  return SP[p.species].crowd * STAR_SHARE[1 + (p.kept ? 1 : 0) + (p.unspoilt ? 1 : 0)] * NOVELTY[Math.min(2, p.nth)] * view * (C.penAge[r] ?? 1)
}
function placePen(P, species, fence, spot) {
  for (const [x, y] of spot.cells) P.use[id(x, y)] = 'pen'
  const pathM = layPath(P, spot.front)
  const nth = P.pens.filter((p) => p.species === species).length
  const heads = SP[species].heads
  const out = fence === 'moat' ? 'held' : fence === 'electric' ? 'out' : SP[species].nightStrength > 1 ? 'out' : spot.kept ? 'tie' : 'out'
  const p = { species, x: spot.x0, y: spot.y0, side: SP[species].side, fence, heads, kept: spot.kept, unspoilt: spot.unspoilt, front: spot.front, back: spot.back, out, isNew: true, nth }
  P.pens.push(p)
  P.cash -= SP[species].priceM + RJ.fences.rows[fence].priceM + pathM
  note(P, `${species} pen (${fence}) at column ${spot.x0} row ${spot.y0}`)
  return p
}

// ------------------------------------------------------------------ eggs, the market, the day
const eggPrice = (P, sp) => C.egg[sp] * P.market * (1 + (P.own[sp] ?? 0))
function buyEggs(P, g, n, reserve) {
  let k = 0
  while (k < n && P.cash - eggPrice(P, g.species) >= reserve) {
    const m = eggPrice(P, g.species)
    P.cash -= m; P.spent.eggs += m; g.crates++; k++; P.eggsBought++; P.eggsByRound = P.eggsByRound ?? {}; P.eggsByRound[P.r] = (P.eggsByRound[P.r] ?? 0) + 1
    P.own[g.species] = (P.own[g.species] ?? 0) + C.ownPush
  }
  if (process.argv.includes('--eggs')) note(P, `eggs for the ${g.species} ground: ${k} of ${n} (heads ${g.heads}, room ${roomOf(g)}, $${P.cash.toFixed(1)}M)`)
  return k
}
function morning(P, rng) {
  P.market *= 1 + P.trend + (rng() * 2 - 1) * C.rivals.noise
  for (const g of P.grounds) {
    for (let k = 0; k < g.crates; k++) g.ages.push(0)
    g.heads += g.crates; g.crates = 0
    if (g.stable) g.ages = g.ages.map((a) => a + 1)
  }
}
function lay(P) {
  for (const g of P.grounds) if (g.hatchery && g.heads >= 2) for (let k = 0; k < C.hatchery.perDay; k++) {
    if (g.heads + g.crates < roomOf(g)) { g.crates++; P.eggsBred++ } else { P.cash += eggPrice(P, g.species) * C.hatchery.sellShare; P.sold++ }
  }
}
function guestsOf(P, r) {
  const pens = sum(P.pens, (p) => penGuests(P, p, r))
  let drive = 0, hunt = 0
  for (const g of P.grounds) { const x = groundGuests(P, g); drive += x.drive; hunt += x.hunt }
  return { pens, drive, hunt, all: Math.round(pens + drive + hunt) }
}
function runDay(P, r) {
  const G = guestsOf(P, r)
  const br = breaches(P, r)
  const counted = br.length ? 0 : G.all
  let fees = 0
  for (const g of P.grounds) if (g.lodge) {
    const take = Math.min(g.lodge.permits, Math.floor(g.heads / C.lodge.headsPerPermit), Math.max(0, g.heads - C.lodge.keep))
    g.heads -= take; g.ages.splice(0, take); fees += take * C.lodge.feeM; P.hunted += take
  }
  lay(P)
  const upkeep = sum(P.buildings, (b) => (UPKEEP[b.kind] ?? 0) + (b.armoury ? UPKEEP.armoury : 0)) + sum(P.grounds, (g) => (g.hatchery ? UPKEEP.hatchery : 0) + (g.lodge ? UPKEEP.lodge + (g.lodge.armoury ? UPKEEP.armoury : 0) : 0) + (g.stable ? UPKEEP.stable : 0))
  const bills = sum(P.pens, (p) => SP[p.species].menace * RJ.fences.rows[p.fence].risk * (p.kept ? 1 : 2)) * C.bill + sum(P.grounds, (g) => g.heads * SP[g.species].menace * C.groundMenace) * C.bill
  P.cash += G.all * TICKET + fees - upkeep - bills
  P.day++
  return { ...G, counted, breaches: br }
}

// ------------------------------------------------------------------ the scripted players
// What each does in a build phase, in the order it does it. `hatch`: when it builds a hatchery on its raptor ground.
const PERSONAS = {
  follower: { reserve: 2, stationR: 10, L: 10, permits: 2, rex: 'advisor', moat: false, stake: 3, hatch: 'advisor', ride: 'advisor', certify: 'lodge' },
  optimiser: { reserve: 0, stationR: 10, L: 11, permits: 3, rex: 'pays', moat: false, stake: 3, hatch: 'forecast', ride: 'perDollar', certify: 'lodge' },
  careful: { reserve: 4, stationR: 10, L: 10, permits: 1, rex: 'rich', moat: true, stake: 2, hatch: 'breeder', ride: 'cheap', certify: 'two' },
  pensOnly: { reserve: 10, stationR: 10, pensOnly: true, rex: 'advisor', moat: false, stake: 3, certify: 'station' },
}
function raptorGround(P) { return P.grounds.find((g) => RAPTORS.has(g.species)) }
function rideGround(P) { return P.grounds.find((g) => !RAPTORS.has(g.species)) }
function daysLeft(P) { return Math.max(1, P.r6end - P.day) }

function bestSpot(P, species, Ls, persona) {
  const spots = groundSpots(P, species, Ls).filter((s) => s.L * C.ground.perLM + s.waysM + s.stationM + 2 <= P.cash - persona.reserve) // the hand shows red what the purse cannot pay for, a station included
  if (!spots.length) return null
  // what the hand shows: the guests the ground would draw full, kept by a yard if a yard could reach it, less its ways' price
  const score = (s) => Math.floor(C.room[species] * s.L) * C.drive[species] * STAR_SHARE[2 + (s.unspoilt ? 1 : 0)] - (s.kept ? 0 : 60) - (s.waysM + s.stationM) * 10 + - 1000 * (persona.slip?.() ?? 0)
  return spots.sort((a, b) => score(b) - score(a))[0]
}
function fixKept(P, g, persona) {
  if (g.kept || P.cash < BUILD.yard + persona.reserve) return
  const s = boxSpots(P, (x, y) => { const d = Math.abs(x - g.backOut[0]) + Math.abs(y - g.backOut[1]); return d <= 6 && !spoils(P, x, y) ? -d : null })[0]
  if (!s) return
  build(P, 'yard', s.x, s.y)
  for (const h of P.grounds) refreshGround(P, h)
  note(P, `keeper yard at column ${s.x} row ${s.y}, for the ground's back gate`)
}
/** Drag a ground's far end further: up to k more cells of length, if the land beyond is free and no hatchery stands there. */
function extendGround(P, g, k) {
  if (g.hatchery || g.L >= C.ground.maxL) return 0
  const d = g.dir === 'EW' ? [Math.sign(g.back[0] - g.front[0]), 0] : [0, Math.sign(g.back[1] - g.front[1])]
  let n = 0
  const own = new Set(g.cells.map(([x, y]) => id(x, y)))
  while (n < k && g.L + n < C.ground.maxL) {
    const step = n + 1
    const row = []
    for (let b = -2; b <= 2; b++) { const x = g.back[0] + d[0] * step + (d[0] ? 0 : b), y = g.back[1] + d[1] * step + (d[1] ? 0 : b); row.push([x, y]) }
    const st = P.buildings.filter((b) => b.kind === 'station').map(center)
    const ok = st.some(([sx, sy]) => Math.hypot(sx - row[2][0] - 0.5, sy - row[2][1] - 0.5) <= 10) &&
      row.every(([x, y]) => inside(x, y) && x <= P.openTo && (isFree(P, id(x, y)) || P.use[id(x, y)] === 'lane')) &&
      row.every(([x, y]) => N8.every(([dx, dy]) => { const nx = x + dx, ny = y + dy; if (!inside(nx, ny) || own.has(id(nx, ny))) return true; const u = P.use[id(nx, ny)]; return u !== 'pen' && u !== 'ground' && u !== 'track' }))
    if (!ok) break
    for (const [x, y] of row) { own.add(id(x, y)); g.cells.push([x, y]); P.use[id(x, y)] = 'ground' }
    const t = row[2]; P.use[id(...t)] = 'track'; g.track.push(t)
    n++
  }
  if (!n) return 0
  g.L += n
  g.back = g.track[g.track.length - 1]; g.backOut = [g.back[0] + d[0], g.back[1] + d[1]]
  P.cash -= n * C.ground.perLM + (inside(...g.backOut) ? layLane(P, g.backOut) : 0)
  refreshGround(P, g)
  note(P, `the ${g.species} ground dragged ${n} longer, to ${g.L}`)
  return n
}
function wantsHatchery(P, persona, g, r) {
  if (!g || g.hatchery || g.heads < 2) return false
  const mode = persona.forceHatch ?? persona.hatch
  if (mode === 'buyer' || !mode) return false
  if (mode === 'breeder') return true
  const price = eggPrice(P, g.species)
  if (mode === 'advisor') return price >= C.egg[g.species] * 1.25 // the card's hatchery tile pulses once eggs cost a quarter more
  if (mode === 'forecast') return price * C.hatchery.perDay * daysLeft(P) * 0.6 >= C.hatchery.priceM + C.hatchery.upkeepM * daysLeft(P)
  return false
}
function addHatchery(P, g) {
  if (P.cash < C.hatchery.priceM) return false
  const s = besideGate(P, g, 'back')
  if (!s) { note(P, 'no room at the back gate for a hatchery'); return false }
  g.hatchery = s; P.cash -= C.hatchery.priceM; P.spent.hatchery += C.hatchery.priceM
  refreshGround(P, g)
  note(P, `hatchery at the back of the ${g.species} ground ($${C.hatchery.priceM}M); eggs cost $${eggPrice(P, g.species).toFixed(2)}M`)
  return true
}
function rideChoice(P, persona) {
  const days = C.days[6]
  const value = (sp) => C.ride[sp] * C.room[sp] * Math.max(0, days - C.tameDays[sp]) + C.drive[sp] * C.room[sp] * Math.min(days, C.tameDays[sp])
  const cost = (sp) => C.egg[sp] * C.room[sp] + C.ground.perLM
  if (persona.ride === 'cheap') return 'gallimimus'
  if (persona.ride === 'perDollar') return [...PLANT].sort((a, b) => value(b) / cost(b) - value(a) / cost(a))[0]
  return [...PLANT].sort((a, b) => value(b) - value(a))[0]
}

function buildPhase(P, persona, r, rng) {
  const res = persona.reserve
  if (r >= 4) placeAct(P, persona)
  if (persona.pensOnly) { pensOnlyPhase(P, persona, r); buildTowers(P, persona); return }
  // round 4's thing: the drive, a ground of raptors
  let rg = raptorGround(P)
  if (!rg && r >= 4) {
    const L = persona.short?.() ? 7 : persona.L
    const spot = bestSpot(P, 'velociraptor', [...new Set([L, L - 1, L - 2, L - 3, C.ground.raptorMinL])].filter((x) => x >= C.ground.raptorMinL), persona) // rule 2: a raptor ground is 9 long at least
    if (spot) { rg = placeGround(P, 'velociraptor', spot, 'the advisor names the drive'); placeStations(P, persona.stationR); rg.crates += Math.min(C.clutch, roomOf(rg)); note(P, `the licence's crate: ${C.clutch} raptor eggs laid on it`) }
    else note(P, 'no room for a ground')
  }
  if (rg && !persona.forgetKept?.()) fixKept(P, rg, persona)
  // round 5's: the tyrannosaur (04's headline) and the hunt
  if (r >= 5) {
    if (rg && !rg.lodge && P.cash >= C.lodge.priceM) {
      const s = besideGate(P, rg, 'front')
      if (s) { rg.lodge = { ...s, permits: persona.permits, armoury: false, weapons: 0 }; P.cash -= C.lodge.priceM; note(P, `hunting lodge at the front of the raptor ground, ${persona.permits} permits a day`) }
    }
    if (rg?.lodge && persona.greedy?.()) rg.lodge.permits = C.lodge.maxPermits
    const rex = P.pens.filter((p) => p.species === 'tyrannosaurus').length
    const armM = persona.certify === 'lodge' && rg?.lodge ? C.lodge.certifyM : persona.certify === 'two' ? 2 * BUILD.certify : BUILD.certify
    const need = SP.tyrannosaurus.priceM + RJ.fences.rows[persona.moat ? 'moat' : 'electric'].priceM + armM + 3 * BUILD.weapon + BUILD.station + 2
    const want = rex === 0 && (persona.rex === 'advisor' ? P.cash >= need + persona.reserve : persona.rex === 'pays' ? P.cash >= need : persona.rex === 'rich' ? P.cash >= need + 15 : false)
    if (want) {
      const spot = penSpot(P, 'tyrannosaurus')
      if (spot) { placePen(P, 'tyrannosaurus', persona.moat ? 'moat' : 'electric', spot); placeStations(P, persona.stationR) } else P.noRexSpot = true
    }
    armoury(P, persona)
  }
  // when yesterday fell short: what the advisor names next (rule 9)
  const short = P.lastCounted !== undefined && P.lastCounted < C.ask[r] && !P.lastBreaches
  if (rg && short && rg.heads + rg.crates >= roomOf(rg) && P.r === r) {
    // one raptor ground a licence (rule 3): once it is as long as it goes, the advisor names a ground of plant-eaters, which round 6 saddles
    if (!extendGround(P, rg, C.ground.maxL - rg.L) && !rideGround(P) && r <= 5 && (r === 4 || P.pens.some((p) => p.species === 'tyrannosaurus') || P.noRexSpot)) {
      const sp = PLANT.filter((q) => P.cash >= C.egg[q] * C.room[q] * 8 + 8 * C.ground.perLM + 4).sort((a, b) => C.room[b] * C.drive[b] - C.room[a] * C.drive[a])[0]
      const spot = sp && bestSpot(P, sp, [8, 7, 6], persona)
      if (spot) { const g2 = placeGround(P, sp, spot, 'the advisor names a second ground'); placeStations(P, persona.stationR); fixKept(P, g2, persona) }
    }
  }
  if (rg?.lodge && short && r >= 5 && rg.lodge.permits < C.lodge.maxPermits && rg.heads >= (rg.lodge.permits + 1) * C.lodge.headsPerPermit) { rg.lodge.permits++; note(P, `a permit more: ${rg.lodge.permits} a day`) }
  // round 6's: the ride
  if (r >= 6) {
    let hg = rideGround(P)
    if (!hg) {
      const sp = persona.slowRide?.() ? 'diplodocus' : rideChoice(P, persona)
      const spot = bestSpot(P, sp, [8, 7, 6], persona)
      if (spot) { hg = placeGround(P, sp, spot, 'the advisor names the ride'); placeStations(P, persona.stationR) }
    }
    if (hg && !hg.stable && P.cash >= C.stable.priceM && !persona.stableLate?.()) {
      const s = besideGate(P, hg, 'front')
      if (s) { hg.stable = s; P.cash -= C.stable.priceM; note(P, `stable at the front of the ${hg.species} ground`) }
    }
    if (hg && short && P.r === r && (!rg || rg.L >= C.ground.maxL || rg.hatchery)) extendGround(P, hg, C.ground.maxL - hg.L)
    if (hg) { fixKept(P, hg, persona); buyEggs(P, hg, roomOf(hg) - hg.heads - hg.crates, res) }
  }
  // eggs or a hatchery for the raptors, then fill the raptor ground to its room (and the lodge's take)
  for (const g2 of P.grounds.filter((g) => g !== rg && r < 6)) buyEggs(P, g2, roomOf(g2) - g2.heads - g2.crates, res)
  if (rg) {
    if (wantsHatchery(P, persona, rg, r)) addHatchery(P, rg)
    if (!persona.forgetEggs?.()) {
      const take = rg.lodge ? Math.min(rg.lodge.permits, Math.floor(rg.heads / C.lodge.headsPerPermit)) : 0
      const want = roomOf(rg) + take - rg.heads - rg.crates - (rg.hatchery ? C.hatchery.perDay : 0)
      const n = persona.halfEggs?.() ? Math.ceil(want / 2) : want
      buyEggs(P, rg, n, res)
    }
  }
  for (const g of P.grounds) refreshGround(P, g)
  if (uncovered(P).length) placeStations(P, persona.stationR)
  buildTowers(P, persona)
}
function armoury(P, persona) {
  const rex = P.pens.filter((p) => p.species === 'tyrannosaurus').length
  if (!rex) return
  const held = () => sum(stationsOf(P).filter((s) => s.armoury), (s) => s.weapons)
  const lodge = raptorGround(P)?.lodge
  const certify = (s, price) => { if (!s.armoury && P.cash >= price) { s.armoury = true; P.cash -= price; note(P, `${s.kind ?? 'lodge'} certified as an armoury`) } }
  if (persona.certify === 'lodge' && lodge) certify(lodge, C.lodge.certifyM)
  else if (persona.certify === 'two') for (const s of P.buildings.filter((b) => b.kind === 'station').slice(0, 2)) certify(s, BUILD.certify)
  else { const s = P.buildings.find((b) => b.kind === 'station'); if (s) certify(s, BUILD.certify) }
  const arm = stationsOf(P).filter((s) => s.armoury)
  while (held() < 3 * rex && arm.length && P.cash >= BUILD.weapon) { arm[held() % arm.length].weapons++; P.cash -= BUILD.weapon }
}
function pensOnlyPhase(P, persona, r) {
  for (let k = 0; k < 3; k++) {
    const options = Object.keys(SP).filter((sp) => SP[sp].round <= r && (sp !== 'tyrannosaurus' || P.cash >= 52))
    const per = (sp) => SP[sp].crowd * NOVELTY[Math.min(2, P.pens.filter((p) => p.species === sp).length)] / SP[sp].priceM
    const sp = options.sort((a, b) => per(b) - per(a)).find((s) => P.cash - SP[s].priceM - (s === 'tyrannosaurus' ? 6 : 0) >= persona.reserve)
    if (!sp) return
    const spot = penSpot(P, sp)
    if (!spot) return
    placePen(P, sp, sp === 'tyrannosaurus' ? 'electric' : 'wire', spot)
    placeStations(P, persona.stationR)
    if (r >= 5) armoury(P, persona)
  }
}

// ------------------------------------------------------------------ the Ice Age and the cut (04 section 8, kept)
function securityKinds(P) {
  const st = P.buildings.filter((b) => b.kind === 'station').map(center)
  const near = pathCells(P).every(([x, y]) => st.some(([sx, sy]) => Math.abs(sx - x) + Math.abs(sy - y) <= RJ.iceAge.shortWalkSteps))
  const arm = stationsOf(P).filter((s) => s.armoury).length >= RJ.iceAge.armouries
  const moats = P.pens.every((p) => !SP[p.species].hunter || p.fence === 'moat') && !P.grounds.some((g) => RAPTORS.has(g.species))
  const kept = P.pens.every((p) => p.kept) && P.grounds.every((g) => g.kept)
  return [near, arm, moats, kept].filter(Boolean).length
}
function stake(P, n) {
  const fits = (taken, x0, y0) => { for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) { const x = x0 + a, y = y0 + b; if (!inside(x, y) || x > P.openTo || !isFree(P, id(x, y)) || taken.has(id(x, y))) return false } return true }
  const touch = (plots, x0, y0) => plots.some(([px, py]) => (Math.abs(px - x0) === 3 && Math.abs(py - y0) < 3) || (Math.abs(py - y0) === 3 && Math.abs(px - x0) < 3))
  const next = (plots, taken) => {
    let best = null
    for (let y0 = 0; y0 + 3 <= H; y0++) for (let x0 = 0; x0 + 3 <= W; x0++) {
      if (!touch(plots, x0, y0) || !fits(taken, x0, y0)) continue
      const s = -Math.hypot(x0 - plots[0][0], y0 - plots[0][1])
      if (!best || s > best.s) best = { x0, y0, s }
    }
    return best
  }
  const grow = (first) => { const plots = [first], taken = new Set(); const mark = ([x0, y0]) => { for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) taken.add(id(x0 + a, y0 + b)) }; mark(first); while (plots.length < RJ.iceAge.parts.length) { const b = next(plots, taken); if (!b) break; plots.push([b.x0, b.y0]); mark([b.x0, b.y0]) } return plots.length }
  for (let k = 0; k < n; k++) {
    let best = null
    if (!P.plots.length) {
      for (let y0 = 0; y0 + 3 <= H; y0++) for (let x0 = 0; x0 + 3 <= W; x0++) if (fits(new Set(), x0, y0)) { const s = grow([x0, y0]) * 100 + x0; if (!best || s > best.s) best = { x0, y0, s } }
    } else best = next(P.plots, new Set())
    if (!best) { note(P, 'no room for the next part of the Ice Age (R142: the project closes)'); return false }
    for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) P.use[id(best.x0 + a, best.y0 + b)] = 'plot'
    P.plots.push([best.x0, best.y0]); P.cash -= RJ.iceAge.stakeM
    if (P.plots.length >= P.waitN && !P.cut) { P.cut = snapshot(P, 'part'); note(P, `THE CUT: the click on part ${P.plots.length} of the Ice Age`) }
  }
  return true
}
function snapshot(P, by) {
  return { by, day: P.day, round: 6, night: nightFacts(P), owned: raptorsOwned(P), heads: { grounds: sum(P.grounds.filter((g) => RAPTORS.has(g.species)), (g) => g.heads), pens: sum(P.pens.filter((p) => RAPTORS.has(p.species)), (p) => p.heads) }, eggs: sum(P.grounds, (g) => g.crates), where: whereTheyLive(P) }
}
const raptorsOwned = (P) => sum(P.pens.filter((p) => RAPTORS.has(p.species)), (p) => p.heads) + sum(P.grounds.filter((g) => RAPTORS.has(g.species)), (g) => g.heads)
function whereTheyLive(P) {
  const parts = P.grounds.filter((g) => RAPTORS.has(g.species) && g.heads).map((g) => `${g.heads} on the ${g.species === 'velociraptor' ? 'raptor' : g.species} ground (columns ${Math.min(...g.cells.map((c) => c[0]))}-${Math.max(...g.cells.map((c) => c[0]))}, rows ${Math.min(...g.cells.map((c) => c[1]))}-${Math.max(...g.cells.map((c) => c[1]))})`)
  for (const p of P.pens.filter((q) => RAPTORS.has(q.species))) parts.push(`${p.heads} in a ${p.species === 'velociraptor' ? 'raptor' : 'dilophosaurus'} pen at ${p.x},${p.y} (${p.out === 'out' ? 'out' : 'held'} at night)`)
  return parts.join('; ')
}

// ------------------------------------------------------------------ the night's facts (README schema), with 05 rule 12's walk
// Jobs: the place nearest the door, then each farthest from those chosen (straight lines, as the band measures), five to
// seven, until the walk is 1,500 m. The walk between them follows the ways: a step on a path, lane or a ground's lit track
// costs 1, a step across grass 3; fences, buildings, water and ridges stop it. A cell is 24 m at night.
function walkCost(P, c) {
  const u = P.use[c]
  if (u === 'path' || u === 'lane' || u === 'both' || u === 'track') return 1
  if (u === 'pen' || u === 'ground' || u === 'bld') return 0
  if (P.terr[c] === '~' || P.terr[c] === '^') return 0
  return 3
}
function walkRoute(P, from, to) {
  const a = id(...from), b = id(...to)
  const dist = new Map([[a, 0]]), prev = new Map(), open = [[0, a]]
  while (open.length) {
    let bi = 0; for (let i = 1; i < open.length; i++) if (open[i][0] < open[bi][0]) bi = i
    const [d, c] = open.splice(bi, 1)[0]
    if (c === b) break
    if (d > dist.get(c)) continue
    const [x, y] = xy(c)
    for (const [dx, dy] of N4) {
      const nx = x + dx, ny = y + dy
      if (!inside(nx, ny)) continue
      const n = id(nx, ny), w = n === b ? 1 : walkCost(P, n)
      if (!w) continue
      if (d + w < (dist.get(n) ?? Infinity)) { dist.set(n, d + w); prev.set(n, c); open.push([d + w, n]) }
    }
  }
  if (!prev.has(b) && a !== b) return [a, b]
  const r = []; for (let k = b; k !== undefined; k = prev.get(k)) r.push(k)
  return r.reverse()
}
const doorOf = (P, b) => {
  let best = null
  for (let x = b.x - 1; x <= b.x + 2; x++) for (let y = b.y - 1; y <= b.y + 2; y++) if (inside(x, y) && walkCost(P, id(x, y)) && (!best || walkCost(P, id(x, y)) < walkCost(P, id(...best)))) best = [x, y]
  return best ?? center(b)
}
function nightFacts(P) {
  const ctl = P.buildings.find((b) => b.kind === 'control'), sh = P.buildings.find((b) => b.kind === 'shelter')
  const door = ctl ? doorOf(P, ctl) : [5, 17], exit = sh ? doorOf(P, sh) : [W - 2, 1]
  const M = 24
  const places = [
    ...P.pens.flatMap((p) => [p.front, p.back]),
    ...P.buildings.filter((b) => ['yard', 'lab', 'station'].includes(b.kind)).map((b) => doorOf(P, b)),
    ...P.grounds.map((g) => g.back),
    ...P.grounds.filter((g) => g.lodge).map((g) => doorOf(P, g.lodge)),
  ].filter((p) => inside(...p))
  const groundAt = new Map(P.grounds.map((g) => [g.back, g]))
  const legTo = (at, j) => { const g = groundAt.get(j); return g ? [...walkRoute(P, at, g.front), ...g.track.slice().sort((u, v) => Math.hypot(u[0] - g.front[0], u[1] - g.front[1]) - Math.hypot(v[0] - g.front[0], v[1] - g.front[1])).map((c) => id(...c))] : walkRoute(P, at, j) }
  const eu = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
  const tourOf = (jobs) => {
    const left = [...jobs], cells = []; let at = door
    while (left.length) { left.sort((u, v) => eu(at, u) - eu(at, v)); const j = left.shift(); cells.push(...legTo(at, j)); at = j }
    cells.push(...walkRoute(P, at, exit))
    return cells
  }
  // a raptor ground's far gate is always a job (this design's one change to rule 12's choice of places); then rule 12 as written
  const chosen = P.grounds.filter((g) => RAPTORS.has(g.species)).map((g) => g.back)
  const straight = (jobs) => { let at = door, m = 0; const left = [...jobs]; while (left.length) { left.sort((u, v) => eu(at, u) - eu(at, v)); const j = left.shift(); m += eu(at, j); at = j } return (m + eu(at, exit)) * M }
  const rest0 = places.filter((p) => !chosen.includes(p)).sort((u, v) => eu(door, u) - eu(door, v))
  if (rest0.length) chosen.push(rest0[0])
  while (chosen.length < 7 && !(chosen.length >= 5 && straight(chosen) >= 1500)) {
    const rest = places.filter((p) => !chosen.includes(p))
    if (!rest.length) break
    // farthest first, as rule 12; a place that would take the walk past R99's 2,100 m is passed over while another will do
    const far = rest.sort((u, v) => Math.min(...chosen.map((c) => eu(v, c))) - Math.min(...chosen.map((c) => eu(u, c))))
    chosen.push(far.find((p) => straight([...chosen, p]) <= 2100) ?? far.sort((u, v) => straight([...chosen, u]) - straight([...chosen, v]))[0])
  }
  const walk = tourOf(chosen)
  const onWalk = [...new Set(walk)].map(xy)
  const toWalk = (p) => Math.min(...onWalk.map(([x, y]) => Math.hypot(x - p[0], y - p[1]))) * M
  const man = (a, b) => (Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1])) * M
  const packs = []
  for (const p of P.pens) if (RAPTORS.has(p.species) && p.out === 'out') packs.push({ name: `${p.species} pen`, raptors: p.heads, ground: 'pen', groundCells: 9, fromDoorM: man(door, p.back), fromWalkM: toWalk(p.back) })
  for (const g of P.grounds) if (RAPTORS.has(g.species) && g.heads) {
    const n = Math.ceil(g.heads / 2)
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) / n, side = k % 2 ? 1.5 : -1.5
      const a = g.track[Math.min(g.track.length - 1, Math.floor(t * g.track.length))]
      const pos = g.dir === 'EW' ? [a[0], a[1] + side] : [a[0] + side, a[1]]
      packs.push({ name: `${g.species} ground`, raptors: Math.min(2, g.heads - 2 * k), ground: 'open', groundCells: (4 * g.L) / n, fromDoorM: man(door, pos), fromWalkM: toWalk(pos) })
    }
  }
  const large = [
    ...P.pens.filter((p) => SP[p.species].large || (!SP[p.species].hunter && SP[p.species].nightStrength > 1)).filter((p) => p.fence !== 'moat').map((p) => ({ species: p.species, fromDoorM: man(door, p.front), fromWalkM: toWalk(p.front), held: false })),
    ...P.grounds.filter((g) => !RAPTORS.has(g.species)).flatMap((g) => g.ages.filter((a) => !g.stable || a < C.tameDays[g.species]).map(() => ({ species: g.species, fromDoorM: man(door, g.front), fromWalkM: toWalk(g.front), held: false }))),
  ]
  const stations = stationsOf(P).map((s) => { const c = center(s); return { fromDoorM: man(door, c), fromWalkM: toWalk(c), armoury: !!s.armoury } })
  const track = P.grounds.filter((g) => RAPTORS.has(g.species)).some((g) => chosen.includes(g.back))
  return { name: P.name, walkM: Math.round(straight(chosen)), routedM: (walk.length - 1) * M, packs, large, stations, jobs: chosen.length, track }
}

// ------------------------------------------------------------------ playing rounds 4 to 6
function note(P, s) { P.log.push({ day: P.day, r: P.r, s, t: P.secs ?? 0 }) }
function play(file, persona, opts = {}) {
  const P = parkOf(file)
  const rng = rngOf(P.seed * 7919 + 17)
  P.trend = C.rivals.lo + rngOf(P.seed * 104729)() * (C.rivals.hi - C.rivals.lo) // the seed's rivals: one trend for every player on this seed
  const pz = { ...persona, ...opts }
  if (opts.firstTimer) Object.assign(pz, slipsOf(rng))
  P.waitN = null; P.cut = null; P.pensOnlyR4 = null
  let share = P.grantShare
  P.cash += (C.grant[4] - 40) * share
  for (const r of [4, 5, 6]) {
    P.r = r
    if (r > 4) { P.cash += C.grant[r] * share; P.openTo = C.maxX[r] }
    const opened = P.day, due = opened + C.days[r]
    P.lastCounted = undefined
    if (r === 6) P.r6end = due
    let outcome = null, dayN = 0, extra = 0
    while (!outcome) {
      dayN++
      morning(P, rng)
      buildPhase(P, pz, r, rng)
      if (r === 6) {
        if (P.waitN === null && P.pens.length + P.grounds.length >= RJ.iceAge.pens) { P.waitN = RJ.iceAge.wait + securityKinds(P); note(P, `the Ice Age opens; the animals wait ${P.waitN} parts`) }
        if (P.waitN !== null && !P.cut) stake(P, pz.stake)
      }
      const d = runDay(P, r)
      P.lastCounted = d.counted; P.lastBreaches = d.breaches.length
      note(P, `day ends: ${d.counted} of ${C.ask[r]} counted (pens ${Math.round(d.pens)}, drive ${Math.round(d.drive)}, hunt ${Math.round(d.hunt)})${d.breaches.length ? ', breached ' + d.breaches.join(' ') : ''}, cash $${P.cash.toFixed(1)}M`)
      const met = d.counted >= C.ask[r]
      if (P.day <= due) P['best' + r] = Math.max(P['best' + r] ?? 0, d.counted)
      if (P.day <= due && d.breaches.length) P['breached' + r] = [...new Set([...(P['breached' + r] ?? []), ...d.breaches])]
      if (r === 4 && met && P.pensOnlyR4 === null) P.pensOnlyR4 = d.pens >= C.ask[r]
      if (met && (r !== 6 || P.day >= due)) outcome = P.day <= due ? 'first' : extra === 1 ? 'late' : 'bridge'
      else if (P.day >= due + extra) {
        if (extra === 0 && d.counted >= 0.9 * C.ask[r] && !d.breaches.length) { extra = 1; P.cash -= RJ.nearMiss.feeM }
        else if (extra <= 1 && !P['bridged' + r]) { P['bridged' + r] = true; extra = (extra || 0) + RJ.bridge.days; P.cash += RJ.bridge.loanM; P.openTo = Math.min(W - 1, P.openTo + RJ.bridge.columns) }
        else outcome = 'missed'
      }
    }
    if (outcome === 'late') P.cash -= 0 // the fee was taken with the extra day
    P.record[r] = { outcome, guests: guestsOf(P, r).all, best: P['best' + r] ?? 0, breached: P['breached' + r] ?? [] }
    if (outcome === 'bridge' || outcome === 'missed') { P.misses++; share = P.misses > 1 ? RJ.bridge.secondMissGrantShare : RJ.bridge.nextGrantShare } else share = 1
    if (r === 6 && !P.cut) P.cut = snapshot(P, 'bell')
  }
  const rg = raptorGround(P)
  P.score = { met: [4, 5, 6].filter((r) => P.record[r].outcome === 'first').length, money: P.cash + sum(P.grounds, (g) => g.heads * eggPrice(P, g.species) * 0.5) }
  return P
}

// ------------------------------------------------------------------ the first-timer (follower's choices, people's slips, minutes)
// Minutes are a model built from the strangers' accounts (research/builder.md section 4; data/README "A first-timer"):
// seconds a click, a day watched, a letter read, a first use of each new gesture, and lost spells at the rates they lost them.
const T = { click: 30, egg: 4, day: 20, letter: 20, learn: { tower: 45, act: 180, ground: 90, eggs: 60, lodge: 60, rex: 90, stable: 45, hatchery: 45, stake: 60, r1: 120, r2: 120, r3: 300 },
  lost: [{ p: 0.35, s: 180, what: 'reads a sign wrong (G: the crossed eye read as hunger)' }, { p: 0.25, s: 120, what: 'hunts for a spot that fits' }, { p: 0.15, s: 120, what: 'moves a thing by mistake (L: 3 min)' }] } // all guesses
function slipsOf(rng) {
  return {
    short: () => rng() < 0.5, forgetKept: () => rng() < 0.35, halfEggs: () => rng() < 0.25, greedy: () => rng() < 0.4,
    forgetEggs: () => rng() < 0.2, slowRide: () => rng() < 0.3, stableLate: () => rng() < 0.3, slip: () => (rng() < 0.1 ? rng() : 0), skipTower: () => rng() < 0.3,
  }
}
function minutesOf(P, file, rng) {
  const src = JSON.parse(readFileSync(here(`../../research/parks/${file}.json`), 'utf8'))
  const early = src.game.rounds.slice(0, 3)
  const lost = () => sum(T.lost, (l) => (rng() < l.p ? l.s : 0))
  const r13 = sum(early.map((g, i) => T.letter + g.clicks * T.click + g.days * T.day + T.learn[`r${i + 1}`] + (i === 1 ? T.learn.tower : 0) + lost())) + (rng() < 0.5 ? 600 : 0) // stranger I: 15 min in round 3 finding views; half the first-timers here
  const by = {}
  for (const e of P.log) { by[e.r] ??= { clicks: 0, eggs: 0, days: 0 }; if (/^day ends/.test(e.s)) by[e.r].days++; else by[e.r].clicks++ }
  const learn = { 4: T.learn.act + T.learn.ground + T.learn.eggs, 5: T.learn.lodge + T.learn.rex + (P.spent.hatchery ? T.learn.hatchery : 0), 6: T.learn.stable + T.learn.stake }
  const r46 = {}
  for (const r of [4, 5, 6]) r46[r] = T.letter + (by[r]?.clicks ?? 0) * T.click + (by[r]?.days ?? 0) * T.day + learn[r] + lost() + Math.round((P.eggsByRound?.[r] ?? 0) / 3) * T.egg
  // today's rounds 4 to 6 on the same park, by the same model: the scripted follower's clicks and days (parks/*.json game.rounds),
  // the Act, the tyrannosaur and the stake to learn, and stranger I's 25 minutes on scenes in round 5 for half the first-timers
  const now = src.game.rounds.slice(3, 6)
  const today = sum(now.map((g, i) => T.letter + g.clicks * T.click + g.days * T.day + [T.learn.act, T.learn.rex, T.learn.stake][i] + lost())) + (rng() < 0.5 ? 1500 : 0)
  return { r13: r13 / 60, r4: r46[4] / 60, r5: r46[5] / 60, r6: r46[6] / 60, r46: (r46[4] + r46[5] + r46[6]) / 60, all: (r13 + r46[4] + r46[5] + r46[6]) / 60, today46: today / 60 }
}

// ------------------------------------------------------------------ run everything
const logAt = process.argv.indexOf('--log')
if (logAt > 0) {
  const [who, seed] = process.argv[logAt + 1].split('-')
  const P = who === 'firstTimer' ? play(`follower-${seed}`, PERSONAS.follower, { firstTimer: true }) : play(`${who === 'pensOnly' ? 'follower' : who}-${seed}`, PERSONAS[who])
  const n = nightOf(P.cut.night)
  for (const e of P.log) console.log(`  r${e.r} day ${e.day}: ${e.s}`)
  for (let y = 0; y < H; y++) { let r = ''; for (let x = 0; x < W; x++) { const c = id(x, y), u = P.use[c]; r += u === null ? P.terr[c] : { path: '=', lane: '-', both: '+', pen: 'P', ground: 'g', track: 't', bld: 'b', plot: 'p' }[u] } console.log(String(y).padStart(2), r) }
  console.log(JSON.stringify({ walkM: P.cut.night.walkM, routedM: P.cut.night.routedM, jobs: P.cut.night.jobs, packs: P.cut.night.packs.map((p) => [p.name, p.raptors, Math.round(p.fromWalkM)]), inReach: n.inReach, where: P.cut.where }))
  process.exit(0)
}
const SEEDS = [...Array(20).keys()].map((k) => k + 1)
const runs = {}
for (const who of ['follower', 'optimiser', 'careful']) runs[who] = SEEDS.map((s) => play(`${who}-${s}`, PERSONAS[who]))
runs.pensOnly = SEEDS.map((s) => play(`follower-${s}`, PERSONAS.pensOnly))
runs.firstTimer = SEEDS.map((s) => play(`follower-${s}`, PERSONAS.follower, { firstTimer: true }))
const choice = {}
for (const who of ['optimiser', 'follower']) choice[who] = SEEDS.map((s) => ({ buy: play(`${who}-${s}`, PERSONAS[who], { forceHatch: 'buyer' }), breed: play(`${who}-${s}`, PERSONAS[who], { forceHatch: 'breeder' }) }))

const nights = {}
for (const [who, ps] of Object.entries(runs)) nights[who] = ps.map((P) => ({ P, n: nightOf(P.cut.night) }))

// ------------------------------------------------------------------ the table
const f0 = (x) => (Number.isFinite(x) ? Math.round(x) : '-')
const f1 = (x) => (Number.isFinite(x) ? x.toFixed(1) : '-')
const mr = (xs, f = f0) => `${f(median(xs))} [${f(Math.min(...xs))}-${f(Math.max(...xs))}]`
const share = (ps, pred) => `${Math.round((100 * ps.filter(pred).length) / ps.length)}`
const WHO = ['follower', 'optimiser', 'careful', 'pensOnly', 'firstTimer']
const rows = []
const row = (label, f, target) => rows.push([label, ...WHO.map((w) => f(w)), target])
row('r4 met at the first deadline, %', (w) => share(runs[w], (P) => P.record[4].outcome === 'first'), 'follower 60-80, opt. 85-95, pens only 0')
row('r5 met at the first deadline, %', (w) => share(runs[w], (P) => P.record[5].outcome === 'first'), 'follower 60-80')
row('r6 met at the first deadline, %', (w) => share(runs[w], (P) => P.record[6].outcome === 'first'), 'follower 60-80')
row('best day by r4 / r5 / r6 deadline', (w) => [4, 5, 6].map((r) => f0(median(runs[w].map((P) => P.record[r].best)))).join(' / '), `asks ${C.ask[4]} / ${C.ask[5]} / ${C.ask[6]}`)
row('rounds 4-6 with a breach day', (w) => `${sum(runs[w], (P) => [4, 5, 6].filter((r) => P.record[r].breached.length).length)}/60`, '')
row('r4 met by pens alone, %', (w) => share(runs[w], (P) => P.pensOnlyR4 === true), '0')
row('raptors owned at the cut', (w) => mr(runs[w].map((P) => P.cut.owned)), '')
row('  of them on open ground', (w) => mr(runs[w].map((P) => P.cut.heads.grounds)), '')
row('raptors in reach of the walk', (w) => mr(nights[w].map((x) => x.n.inReach)), '22-34 (need.md)')
row('parks under 22 in reach', (w) => `${nights[w].filter((x) => x.n.inReach < 22).length}/20`, 'follower, opt., careful 0')
row('walk runs down the raptor track', (w) => `${nights[w].filter((x) => x.P.cut.night.track).length}/20`, '')
row('walk, m', (w) => mr(nights[w].map((x) => x.n.walkM)), '1500-2100')
row('night: skilled lost /100', (w) => mr(nights[w].map((x) => x.n.skilled.lostOf100)), '5 or fewer')
row('night: first-timer lost /100', (w) => mr(nights[w].map((x) => x.n.firstTimer.lostOf100)), '3 to 20')
row('night: ft men, median (mean)', (w) => `${f0(median(nights[w].map((x) => x.n.firstTimer.men)))} (${f1(median(nights[w].map((x) => x.n.firstTimer.menMean)))})`, '1 or 2')
row('night: skilled kills', (w) => mr(nights[w].map((x) => x.n.skilled.kills)), '6 or more')
row('night: rounds in the park', (w) => mr(nights[w].map((x) => x.n.rounds)), '1.6 a raptor awake')
row('night: quiet stretch, s (longest)', (w) => mr(nights[w].map((x) => Math.max(x.n.skilled.quietS, x.n.firstTimer.quietS))), '90 or less')
row('night: proxy targets met', (w) => mr(nights[w].map((x) => x.n.met)) + '/12', '')
row('cut on R6 day (part/bell)', (w) => `${f0(median(runs[w].map((P) => P.cut.day - (P.r6end - C.days[6]))))} (${runs[w].filter((P) => P.cut.by === 'part').length}/${runs[w].filter((P) => P.cut.by === 'bell').length})`, 'unpredictable')
row('towers at the cut (parks with one)', (w) => `${sum(runs[w], (P) => P.towers.length)} (${runs[w].filter((P) => P.towers.length).length}/20)`, '')
row('hatchery built, parks', (w) => `${runs[w].filter((P) => P.spent.hatchery).length}/20`, '')
row('eggs bought / bred / hunted', (w) => `${f0(median(runs[w].map((P) => P.eggsBought)))} / ${f0(median(runs[w].map((P) => P.eggsBred)))} / ${f0(median(runs[w].map((P) => P.hunted)))}`, '')
row('egg price at the cut, x', (w) => mr(runs[w].map((P) => eggPrice(P, 'velociraptor') / C.egg.velociraptor), f1), '')
const wins = (who) => { const c = choice[who]; const b = c.filter((x) => cmp(x.breed, x.buy) > 0).length, u = c.filter((x) => cmp(x.breed, x.buy) < 0).length; return `${b} / ${u} / ${20 - b - u}` }
function cmp(a, b) { return a.score.met !== b.score.met ? a.score.met - b.score.met : a.score.money - b.score.money }
rows.push(['breed beats buy / buy beats breed / tie', wins('follower'), wins('optimiser'), '', '', '', 'neither on every seed'])
const ftMin = runs.firstTimer.map((P) => minutesOf(P, `follower-${P.seed}`, rngOf(P.seed * 31)))
rows.push(['first-timer minutes r1-3 / r4-6 / all', '', '', '', '', `${f0(median(ftMin.map((m) => m.r13)))} / ${f0(median(ftMin.map((m) => m.r46)))} / ${f0(median(ftMin.map((m) => m.all)))} [${f0(pct(ftMin.map((m) => m.all), 0.1))}-${f0(pct(ftMin.map((m) => m.all), 0.9))}]`, 'all 15-25 (04)'])
rows.push(['  today\'s r4-6, same model (stranger I: 70)', '', '', '', '', `${f0(median(ftMin.map((m) => m.today46)))} [${f0(pct(ftMin.map((m) => m.today46), 0.1))}-${f0(pct(ftMin.map((m) => m.today46), 0.9))}]`, ''])

const head = ['20 seeds, median [range]', 'follower', 'optimiser', 'careful', 'pens only', 'first-timer', 'target']
const w = head.map((h, i) => Math.max(h.length, ...rows.map((r) => String(r[i]).length)))
const line = (r) => r.map((c, i) => String(c).padEnd(w[i])).join('  ').trimEnd()
console.log(line(head)); for (const r of rows) console.log(line(r))
console.log('(breed/buy row: the follower\'s column, then the optimiser\'s, each played on all 20 seeds both ways; winner by rounds 4-6 met, then cash plus half the heads\' egg value)')
for (const w of ['follower', 'optimiser', 'careful']) {
  const miss = {}
  for (const { n } of nights[w]) for (const t of n.targets) if (t.met === false) miss[t.name] = (miss[t.name] ?? 0) + 1
  console.log(`night targets missed, ${w}: ${Object.entries(miss).map(([k, v]) => `${k} on ${v}`).join('; ') || 'none'}`)
}

// one first-timer's rounds 4 to 6
const ft = runs.firstTimer[0]
console.log(`\nA first-timer, seed ${ft.seed} (follower-${ft.seed}'s park), rounds 4 to 6 (minutes: ${f1(ftMin[0].r4)}, ${f1(ftMin[0].r5)}, ${f1(ftMin[0].r6)}):`)
const keep = ft.log.filter((e) => !/^station/.test(e.s))
for (const e of keep) console.log(`  r${e.r} day ${e.day}: ${e.s}`)

if (process.argv.includes('--dist')) for (const w of WHO) console.log(w, [4, 5, 6].map((r) => runs[w].map((P) => `${P.seed}:${P.record[r].best}${P.record[r].breached.join('')}`).join(' ')).join(' | '))
if (process.argv.includes('--parks')) {
  for (const who of WHO) for (const { P, n } of nights[who]) console.log(`${who} ${P.name}: owned ${P.cut.owned}, in reach ${n.inReach}, walk ${n.walkM} m, ft lost ${f1(n.firstTimer.lostOf100)}, rounds ${n.rounds}; r4-6 ${[4, 5, 6].map((r) => P.record[r].outcome).join(' ')}; ${P.cut.where}`)
}
