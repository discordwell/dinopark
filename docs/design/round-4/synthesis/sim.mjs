// sim.mjs, design round 4's synthesis (2026-12-19): rounds 4 to 6 as 06-revised.md states them (the Raptor Safari,
// the hunt, the ride on a pen, eggs or a hatchery, the themed viewing tower), played on the scripted players' parks at
// the end of round 3 (../research/parks/), seeds 1 to 20, with the night read by ../research/night/proxy.mjs.
// Built from seat C's sim (../drafts/C/sim.mjs); what changed is listed in 06-revised.md section 10.
//   node sim.mjs              the table against the first five things, then one first-timer's rounds 4 to 6
//   node sim.mjs --parks      also one line per park (where its raptors live, its night)
//   node sim.mjs --log follower-3     one park's log and map ("firstTimer-3", "pensOnly-3" also work)
//   node sim.mjs --ablate     each change the sim forced, taken back one at a time (about a minute, one process)
//   --cols N --p4 --p5 --a4 --a5 --a6 --g4 --maxL --stock --bid --hp --hd --optLong   try another value of that rule's number
// Stand-alone: Node's fs and the research's night proxy only. Every constant in C is labelled; "guess" means the round's.
import { readFileSync } from 'node:fs'
import { nightOf } from '../research/night/proxy.mjs'

const here = (p) => new URL(p, import.meta.url)
const RJ = JSON.parse(readFileSync(here('../research/data/rounds.json'), 'utf8'))
const SP = RJ.species.rows
const STAR_SHARE = RJ.stars.starShare.value // [0, .4, .7, 1] (04)
const NOVELTY = RJ.stars.novelty.value // [1, .5, .25] (04)
const LAY = RJ.penCost.lay
const TICKET = RJ.day.ticketM // $0.012M a guest a day

// ------------------------------------------------------------------ the rules' numbers (06-revised.md section 3)
const flag = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? Number(process.argv[i + 1]) : d }
const COLS = flag('--cols', 34)
const C = {
  cols: COLS, // guess, tuned: the site grows four columns east (rule 9); 30 is today's
  maxX: { 4: COLS - flag('--p4', 7), 5: COLS - flag('--p5', 5), 6: COLS - 1 }, // guess, tuned: the last open column in rounds 4, 5 and 6, 27, 29 and 33 (today 21, 23, 29 of 30)
  ask: { 4: flag('--a4', 1250), 5: flag('--a5', 1650), 6: flag('--a6', 2000) }, // guesses tuned here (today 1100, 1330, 1500)
  days: { 4: 3, 5: 2, 6: 3 }, // ROUNDS, kept
  grant: { 4: flag('--g4', 50), 5: 45, 6: 45 }, // round 4 a guess tuned here (today 40); 5 and 6 kept
  crate: 12, // guess (seat C): round 4's letter brings a crate of raptor eggs; they hatch on the Raptor Safari as it is laid
  penAge: { 4: 0.65, 5: 0.6, 6: 0.5 }, // guess (seat C, tuned there): every pen draws this share of its round-3 guests from round 4's letter on
  ground: { width: 5, minL: 9, maxL: flag('--maxL', 11), perLM: 0.5 }, // guess (seat C): 5 across, the track down the middle; the drag stops at 9 and at 11
  stock: flag('--stock', 22), // raptors the Raptor Safari holds at any length: the night's floor (need.md: 22), tuned here; 0 = seat C's 2.5 a cell
  room: 2.5, // seat C's raptors a cell of length (need.md, a pair to 4 cells of ground), used only when stock is 0
  perCell: 60, // guests a cell of track draws at 3 stars when the safari is full, guess (seat C's 2.5 raptors x 24)
  egg: 1.5, // $M, a raptor egg as round 4 opens, guess (seats A, C)
  ownBid: flag('--bid', 0.03), // guess (seat A): each egg the player buys makes the next this much dearer, for good
  rivals: { lo: 0.1, hi: 0.6 }, // guess (seat A): as rounds 5 and 6 open, the rivals' bids raise the egg by this much, drawn by seed
  hatchery: { priceM: flag('--hp', 6), upkeepM: 0.4, perDay: flag('--hd', 1), sellShare: 0.5, offeredAt: 1.25 }, // guess; offered when an egg first costs a quarter more than at the licence
  lodge: { priceM: 8, upkeepM: 0.4, guestsPerParty: 120, headsPerParty: 4, feeM: 1.0, maxParties: 3, certifyM: 4 }, // guess (seat C); each party takes one raptor, no floor (seat A)
  stable: { priceM: 8, upkeepM: 0.4 }, // guess (seats B, C)
  ride: { gallimimus: 24, stegosaurus: 45, triceratops: 50, diplodocus: 110 }, // guests a tame animal carries, at 3 stars, guess (seat C)
  tower: { priceM: 4, bonus: 0.25, cells: 3, kinds: 3 }, // price a guess; bonus, cells and kinds are today's scene rule (SCENE_BONUS, STARS.sceneCells, SCENE_SPECIES)
  bill: 3, // $M, a breakout's mean bill (DAY: $1M + $0.15M a step, at most $6M)
  groundMenace: 0.25, // guess (seat C): a raptor on open ground breaks out at this share of its species' menace
  moatPensOnly: true, // the Ice Age's "every hunter behind a moat" reads pens only (night judge; seats A, E)
  tameHeld: true, // a tame animal stays by its stable at night (06 decision 4, kept)
}
const BASE = JSON.parse(JSON.stringify(C))

const BUILD = { yard: 6, station: 8, control: 4, shelter: 6, weapon: 1, certify: 8 } // FB_BUILDING, ARMOURY ($M)
const UPKEEP = { yard: 0.4, station: 0.4, armoury: 0.4 }
let W = C.cols
const H = 20
const RAPTOR = 'velociraptor' // the data's only raptor
const PLANT = ['gallimimus', 'stegosaurus', 'triceratops', 'diplodocus']
// the marks a tower counts: era and diet from the data's tags; size by R145 (large, and colossal which is also large; no small)
const MARKS = Object.fromEntries(Object.entries(SP).map(([sp, row]) => [sp, [...row.tags.filter((t) => ['cretaceous', 'jurassic', 'hunter', 'grazer'].includes(t)),
  ...(['stegosaurus', 'triceratops', 'diplodocus', 'tyrannosaurus'].includes(sp) ? ['large'] : []), ...(['diplodocus', 'tyrannosaurus'].includes(sp) ? ['colossal'] : [])]]))
// a large animal out at night, as seat C's sim and the band read it: the tyrannosaur, and plant-eaters stronger than wire
const LARGE_AT_NIGHT = (sp) => SP[sp].large || (!SP[sp].hunter && SP[sp].nightStrength > 1)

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
const FILES = {}
const fileOf = (name) => (FILES[name] ??= JSON.parse(readFileSync(here(`../research/parks/${name}.json`), 'utf8')))
function parkOf(file) {
  const src = fileOf(file)
  const e = src.end3
  const terr = new Array(W * H).fill('.'), use = new Array(W * H).fill(null)
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const ch = x < 30 ? e.map[y][x] : e.map[y][24 + ((x - 30) % 6)] // columns past 30 repeat parcel 6's terrain (guess, seat C)
    if ('.f~^'.includes(ch)) terr[id(x, y)] = ch
    else if (ch === '=') use[id(x, y)] = 'path'
    else if (ch === '-') use[id(x, y)] = 'lane'
    else if (ch === '+') use[id(x, y)] = 'both'
    else if ('GSTDFRX'.includes(ch)) use[id(x, y)] = 'pen'
    else use[id(x, y)] = 'bld'
  }
  const at = (c) => [c % 30, Math.floor(c / 30)]
  const pens = e.pens.map((p) => ({ species: p.species, x: p.x, y: p.y, side: p.side, fence: p.fence, base: p.guests, stars: p.stars, heads: p.heads, kept: p.kept, front: at(p.front), back: at(p.back), out: p.outAtNight, isNew: false, stable: null }))
  const buildings = e.buildings.map((b) => ({ kind: b.kind, x: b.x, y: b.y, armoury: false, weapons: 0 }))
  return {
    name: src.name, seed: src.source.seed, player: src.source.player, terr, use, pens, buildings, safari: null, plots: [], towers: [],
    cash: e.cashM, day: e.day, grantShare: e.grantPaidM / 40, record: {}, misses: 0, openTo: C.maxX[4],
    market: 1, bought: 0, log: [], spent: { eggs: 0, hatchery: 0 }, eggsBought: 0, eggsBred: 0, hunted: 0, sold: 0, firsts: {},
  }
}

const isFree = (P, c) => P.use[c] === null && (P.terr[c] === '.' || P.terr[c] === 'f')
const center = (b) => [b.x + 1, b.y + 1]
const works = (P) => [...P.buildings.filter((b) => ['yard', 'station', 'control', 'lab'].includes(b.kind)).map(center),
  ...(P.safari?.hatchery ? [[P.safari.hatchery.x + 1, P.safari.hatchery.y + 1]] : [])]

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
/** The same search run once from every goal cell: `routeIn(f, from)` then gives a route without a new search. */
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

// ------------------------------------------------------------------ the Raptor Safari (rule 2)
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
/** Every strip the Raptor Safari could take, with the stars and price the hand would show (a station included where the track needs one). */
function groundSpots(P, Ls) {
  const out = []
  const reach = SP[RAPTOR].reach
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
    const inStrip = (q) => q.built ? false : cells.some(([x, y]) => x >= q.x && x <= q.x + 1 && y >= q.y && y <= q.y + 1)
    // s.7: every cell of the track within a station's 10 cells, built or one the hand carries (seat A); red only where neither can be
    if (!track.every(([x, y]) => cover.some((q) => !inStrip(q) && Math.hypot(q.c[0] - x - 0.5, q.c[1] - y - 0.5) <= 10))) continue
    const stationM = track.every(([x, y]) => cover.some((q) => q.built && Math.hypot(q.c[0] - x - 0.5, q.c[1] - y - 0.5) <= 10)) ? 0 : BUILD.station
    const price = (r, lay) => (r ? sum(r, (c) => (P.use[c] ? 0 : lay[P.terr[c] === '~' ? 'water' : P.terr[c] === 'f' ? 'forest' : 'open'])) : 99)
    const routes = ends.map((end, k) => routeIn(pathF, outside(end, k)))
    const dists = routes.map((r) => (r ? price(r, LAY.path) : 99))
    const k = dists[0] <= dists[1] ? 0 : 1
    if (dists[k] >= 99) continue
    const laneR = routeIn(laneF, outside(ends[1 - k], 1 - k))
    const front = ends[k], back = ends[1 - k], backOut = outside(back, 1 - k), frontOut = outside(front, k)
    if (!gateBox(P, cells, front)) continue // the lodge needs room at the front gate
    const yr = inside(...backOut) ? routeIn(yardF, backOut) : null
    const steps = yr ? yr.length - 1 : 99
    const kept = steps <= reach, unspoilt = !spoiled(P, front)
    out.push({ dir, L, x0, y0, cells, track, front, back, frontOut, backOut, waysM: dists[k] + price(laneR, LAY.lane), stationM, kept, unspoilt, steps })
  }
  return out
}
function placeSafari(P, spot, why) {
  const price = spot.L * C.ground.perLM
  for (const [x, y] of spot.cells) P.use[id(x, y)] = 'ground'
  for (const [x, y] of spot.track) P.use[id(x, y)] = 'track'
  const pathM = layPath(P, spot.frontOut) + layLane(P, spot.backOut)
  const g = { ...spot, heads: 0, lodge: null, hatchery: null, day: P.day }
  P.safari = g
  P.cash -= price + pathM
  note(P, `the Raptor Safari, ${spot.L} long, ${spot.dir === 'EW' ? 'east-west' : 'north-south'} at column ${spot.x0} row ${spot.y0} (${why}), $${(price + pathM).toFixed(1)}M`)
  return g
}
const roomOf = (g) => C.stock || Math.floor(C.room * g.L)
function starsOf(g) { return 1 + (g.kept ? 1 : 0) + (g.unspoilt ? 1 : 0) }
function refreshGround(P, g) {
  g.kept = keeperSteps(P, g.backOut) <= SP[RAPTOR].reach
  g.unspoilt = !spoiled(P, g.front)
}
function parties(g) { return g.lodge ? Math.min(g.lodge.parties, Math.floor(g.heads / C.lodge.headsPerParty)) : 0 }
function safariGuests(P, g) {
  const share = STAR_SHARE[starsOf(g)] * towerBonus(P, g.front, RAPTOR)
  return { drive: (Math.min(g.heads, roomOf(g)) / roomOf(g)) * g.L * C.perCell * share, hunt: C.lodge.guestsPerParty * parties(g) * share }
}
/** A 2 by 2 building against the safari's fence: the lodge at the front gate, the hatchery anywhere along the back half. */
function besideGate(P, g, end) {
  const best = end === 'front' ? gateBox(P, g.cells, g.front) : gateBox(P, g.cells, g.back, Math.ceil(g.L / 2))
  if (best) for (let dx = 0; dx < 2; dx++) for (let dy = 0; dy < 2; dy++) P.use[id(best.x + dx, best.y + dy)] = 'bld'
  return best
}
/** The nearest free 2 by 2 touching a strip's cells within r of one gate, or null. */
function gateBox(P, strip, [ex, ey], r = 3) {
  const near = new Set(strip.filter(([gx, gy]) => Math.max(Math.abs(gx - ex), Math.abs(gy - ey)) <= r).map(([x, y]) => id(x, y)))
  const mine = new Set(strip.map(([x, y]) => id(x, y)))
  let best = null
  for (let x = ex - r - 2; x <= ex + r + 1; x++) for (let y = ey - r - 2; y <= ey + r + 1; y++) {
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
function frontsOf(P) { return [...P.pens.map((p) => p.front), ...(P.safari ? [P.safari.front] : [])] }
const spoils = (P, x, y) => frontsOf(P).some(([fx, fy]) => Math.max(Math.abs(fx - x - 0.5), Math.abs(fy - y - 0.5)) <= 2.5)
function build(P, kind, x, y, extra = {}) {
  for (let dx = 0; dx < 2; dx++) for (let dy = 0; dy < 2; dy++) P.use[id(x + dx, y + dy)] = 'bld'
  const b = { kind, x, y, armoury: false, weapons: 0, ...extra }
  P.buildings.push(b)
  P.cash -= BUILD[kind] ?? 0
  return b
}
const pathCells = (P) => { const out = []; for (let c = 0; c < W * H; c++) if (P.use[c] === 'path' || P.use[c] === 'both') out.push(xy(c)); if (P.safari) out.push(...P.safari.track); return out }
const stationsOf = (P) => [...P.buildings.filter((b) => b.kind === 'station'), ...(P.safari?.lodge ? [P.safari.lodge] : [])]
function uncovered(P, r = 10) {
  const st = stationsOf(P).map(center)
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
/** No free spot reaches a path cell: sell the old pen nearest it, as today's optimiser did on seed 8. */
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
  placeStations(P, 10)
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
  placeStations(P, 10)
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
  const cover = [...stationsOf(P).map(center), ...boxSpots(P, () => 0).map((b) => [b.x + 1, b.y + 1])]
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
// ------------------------------------------------------------------ the themed viewing tower (today's scene, as the owner put it; rule 8)
const viewers = (P) => [...P.pens.map((p) => ({ front: p.front, species: p.species })), ...(P.safari ? [{ front: P.safari.front, species: RAPTOR }] : [])]
const near = (a, b) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1])) <= C.tower.cells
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
const tame = (p) => !!p.stable && p.stable.tame
function penGuests(P, p, r) {
  const fade = tame(p) ? 1 : (C.penAge[r] ?? 1) // a ridden pen stops fading (rule 7, seat B)
  const bare = p.isNew ? SP[p.species].crowd * STAR_SHARE[1 + (p.kept ? 1 : 0) + (p.unspoilt ? 1 : 0)] * NOVELTY[Math.min(2, p.nth)] * RJ.fences.rows[p.fence].view : p.base
  const ride = tame(p) ? C.ride[p.species] * STAR_SHARE[p.stars ?? 3] : 0
  return (bare * fade + ride) * towerBonus(P, p.front, p.species)
}
function placePen(P, species, fence, spot) {
  for (const [x, y] of spot.cells) P.use[id(x, y)] = 'pen'
  const pathM = layPath(P, spot.front)
  const nth = P.pens.filter((p) => p.species === species).length
  const out = fence === 'moat' ? 'held' : fence === 'electric' ? 'out' : SP[species].nightStrength > 1 ? 'out' : spot.kept ? 'tie' : 'out'
  const stars = 1 + (spot.kept ? 1 : 0) + (spot.unspoilt ? 1 : 0)
  const p = { species, x: spot.x0, y: spot.y0, side: SP[species].side, fence, heads: SP[species].heads, kept: spot.kept, unspoilt: spot.unspoilt, stars, front: spot.front, back: spot.back, out, isNew: true, nth, stable: null }
  P.pens.push(p)
  P.cash -= SP[species].priceM + RJ.fences.rows[fence].priceM + pathM
  note(P, `${species} pen (${fence}) at column ${spot.x0} row ${spot.y0}`)
  return p
}

// ------------------------------------------------------------------ eggs, the market, the day
const eggPrice = (P) => C.egg * P.market * (1 + C.ownBid) ** P.bought
function buyEggs(P, g, n, reserve) {
  let k = 0
  while (k < n && g.heads < roomOf(g) && P.cash - eggPrice(P) >= reserve) {
    const m = eggPrice(P)
    P.cash -= m; P.spent.eggs += m; g.heads++; k++; P.eggsBought++; P.bought++ // an egg hatches where it drops (seat B)
    P.eggsByRound = P.eggsByRound ?? {}; P.eggsByRound[P.r] = (P.eggsByRound[P.r] ?? 0) + 1
  }
  if (k) offerHatchery(P)
  return k
}
/** The advisor names the hatchery the first time an egg costs a quarter more than at the licence (section 3a). */
function offerHatchery(P) {
  if (!P.firsts.hatcheryOffer && P.safari && eggPrice(P) >= C.egg * C.hatchery.offeredAt) { P.firsts.hatcheryOffer = P.day; note(P, `an egg now costs $${eggPrice(P).toFixed(2)}M: the advisor names the hatchery`) }
}
function morning(P) {
  const g = P.safari
  if (g?.lodge && !C.huntAtDusk) { const take = C.keep22 ? Math.min(parties(g), Math.max(0, g.heads - 22)) : parties(g); g.heads -= take; P.fees = take * C.lodge.feeM; P.hunted += take } // each party takes one raptor at dawn, so the night meets a stocked safari (rule 6)
  if (g?.hatchery && g.heads >= 2) for (let k = 0; k < C.hatchery.perDay; k++) {
    if (g.heads < roomOf(g)) { g.heads++; P.eggsBred++ } else { P.cash += eggPrice(P) * C.hatchery.sellShare; P.sold++ }
  }
  for (const p of P.pens) if (p.stable && !p.stable.tame && p.kept) { p.stable.tame = true; if (!P.firsts.tame) { P.firsts.tame = P.day; note(P, `a saddle on the ${p.species}: the advisor says guests will pay to ride it`) } }
}
function guestsOf(P, r) {
  const pens = sum(P.pens, (p) => penGuests(P, p, r))
  const s = P.safari ? safariGuests(P, P.safari) : { drive: 0, hunt: 0 }
  return { pens, drive: s.drive, hunt: s.hunt, all: Math.round(pens + s.drive + s.hunt) }
}
function runDay(P, r) {
  const G = guestsOf(P, r)
  const br = breaches(P, r)
  const counted = br.length ? 0 : G.all
  let fees = 0
  const g = P.safari
  fees += P.fees ?? 0; P.fees = 0
  if (g?.lodge && C.huntAtDusk) { const take = parties(g); g.heads -= take; fees += take * C.lodge.feeM; P.hunted += take } // seat C: at the day's end (ablation only)
  const upkeep = sum(P.buildings, (b) => (UPKEEP[b.kind] ?? 0) + (b.armoury ? UPKEEP.armoury : 0)) +
    (g ? (g.hatchery ? C.hatchery.upkeepM : 0) + (g.lodge ? C.lodge.upkeepM + (g.lodge.armoury ? UPKEEP.armoury : 0) : 0) : 0) +
    sum(P.pens, (p) => (p.stable ? C.stable.upkeepM : 0))
  const bills = sum(P.pens, (p) => SP[p.species].menace * RJ.fences.rows[p.fence].risk * (p.kept ? 1 : 2)) * C.bill + (g ? g.heads * SP[RAPTOR].menace * C.groundMenace * C.bill : 0)
  P.cash += G.all * TICKET + fees - upkeep - bills
  P.day++
  return { ...G, counted, breaches: br }
}

// ------------------------------------------------------------------ the scripted players
// L: how the player drags the Raptor Safari ('long' as far as it goes, 'gap' to the day's gap, or a length).
// parties: the lodge's board. hatch: when it builds a hatchery. stables: how it saddles pens in round 6.
const PERSONAS = {
  follower: { reserve: 2, L: 'long', parties: 2, rex: 'advisor', moat: false, stake: 3, hatch: 'advisor', stables: 'advisor', certify: 'lodge' },
  optimiser: { reserve: 0, L: process.argv.includes('--optLong') ? 'long' : 'gap', parties: 3, rex: 'pays', moat: false, stake: 3, hatch: 'forecast', stables: 'perDollar', certify: 'lodge' },
  careful: { reserve: 4, L: 10, parties: 1, rex: 'advisor', rexFirst: true, moat: true, stake: 2, hatch: 'breeder', stables: 'one', certify: 'two' }, // seat C's waited $6M more for the tyrannosaur and missed round 5 on every seed (builder, engineer)
  pensOnly: { reserve: 10, pensOnly: true, rex: 'advisor', moat: false, stake: 3, certify: 'station' },
}
function daysLeft(P) { return Math.max(1, P.r6end - P.day) }
function lengths(P, persona, r) {
  const { minL, maxL } = C.ground
  const all = []; for (let L = maxL; L >= minL; L--) all.push(L)
  if (persona.short?.()) return [minL] // the first-timer lets go where the drag starts
  if (persona.L === 'long') return all
  if (persona.L === 'gap') { // the optimiser sizes it to the day's gap (seat A), the hand's +N read off the ghost
    const gap = C.ask[r] - guestsOf(P, r).all
    const fit = all.slice().reverse().find((L) => L * C.perCell * STAR_SHARE[2] >= gap)
    return fit ? all.filter((L) => L <= fit) : all
  }
  return all.filter((L) => L <= persona.L)
}
function bestSpot(P, Ls, persona) {
  const fits = groundSpots(P, Ls)
  if (!fits.length) P.landless = true // nowhere on open land, whatever the purse
  const spots = fits.filter((s) => s.L * C.ground.perLM + s.waysM + s.stationM + 2 <= P.cash - persona.reserve) // the hand shows red what the purse cannot pay for, a station included
  if (!spots.length) return null
  // what the hand shows: the guests it would draw full, kept by a yard if one could reach it, less its ways' price; the longest first
  const score = (s) => s.L * 1000 + s.L * C.perCell * STAR_SHARE[2 + (s.unspoilt ? 1 : 0)] - (s.kept ? 0 : 60) - (s.waysM + s.stationM) * 10 - 1e5 * (persona.slip?.() ?? 0)
  return spots.sort((a, b) => score(b) - score(a))[0]
}
function fixKept(P, g, persona) {
  if (g.kept || P.cash < BUILD.yard + persona.reserve) return
  const s = boxSpots(P, (x, y) => { const d = Math.abs(x - g.backOut[0]) + Math.abs(y - g.backOut[1]); return d <= 6 && !spoils(P, x, y) ? -d : null })[0]
  if (!s) return
  build(P, 'yard', s.x, s.y)
  refreshGround(P, g)
  note(P, `keeper yard at column ${s.x} row ${s.y}, for the safari's back gate`)
}
/** Drag the far gate out: up to k more cells of length, if the land beyond is free and no hatchery stands there. */
function extendGround(P, g, k) {
  if (g.L >= C.ground.maxL) return 0
  const d = g.dir === 'EW' ? [Math.sign(g.back[0] - g.front[0]), 0] : [0, Math.sign(g.back[1] - g.front[1])]
  let n = 0
  const own = new Set(g.cells.map(([x, y]) => id(x, y)))
  while (n < k && g.L + n < C.ground.maxL) {
    const step = n + 1
    const row = []
    for (let b = -2; b <= 2; b++) { const x = g.back[0] + d[0] * step + (d[0] ? 0 : b), y = g.back[1] + d[1] * step + (d[1] ? 0 : b); row.push([x, y]) }
    const st = stationsOf(P).map(center)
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
  note(P, `the Raptor Safari's far gate dragged ${n} out, to ${g.L}`)
  return n
}
function wantsHatchery(P, persona, g) {
  if (!g || g.hatchery || g.heads < 2 || !P.firsts.hatcheryOffer) return false // offered only once the advisor has named it
  const mode = persona.forceHatch ?? persona.hatch
  if (mode === 'buyer' || !mode) return false
  if (persona.rexFirst && P.r >= 5 && !P.pens.some((p) => p.species === 'tyrannosaurus')) return false // the headline before the hatchery
  if (mode === 'breeder' || mode === 'advisor') return P.cash >= C.hatchery.priceM + persona.reserve
  const price = eggPrice(P)
  if (mode === 'forecast') return price * Math.min(C.hatchery.perDay, parties(g) || 1) * daysLeft(P) * 0.8 >= C.hatchery.priceM + C.hatchery.upkeepM * daysLeft(P)
  return false
}
function addHatchery(P, g) {
  if (P.cash < C.hatchery.priceM) return false
  const s = besideGate(P, g, 'back')
  if (!s) { note(P, 'no room at the back gate for a hatchery'); return false }
  g.hatchery = s; P.cash -= C.hatchery.priceM; P.spent.hatchery += C.hatchery.priceM
  refreshGround(P, g)
  note(P, `hatchery at the safari's back gate ($${C.hatchery.priceM}M); an egg costs $${eggPrice(P).toFixed(2)}M`)
  return true
}
/** Round 6: saddle plant-eater pens (rule 7). The gain the hand shows: the fade stopped and the riders, at the pen's stars. */
function stableGain(P, p) { return (p.isNew ? 0 : p.base) * (1 - C.penAge[6]) + C.ride[p.species] * STAR_SHARE[p.stars ?? 3] }
function saddle(P, persona, short) {
  const free = P.pens.filter((p) => PLANT.includes(p.species) && !p.stable)
  if (!free.length) return
  const pick = (ps) => ps.sort((a, b) => stableGain(P, b) - stableGain(P, a))[0]
  const put = (p) => { p.stable = { tame: false }; P.cash -= C.stable.priceM; note(P, `stable at the ${p.species} pen's front${p.kept ? '' : ' (its bowl is empty: no saddle till it is fed)'}`) }
  if (persona.stableLate?.()) return
  if (persona.stables === 'one') { if (!P.pens.some((p) => p.stable) && P.cash >= C.stable.priceM + persona.reserve) put(pick(free)) ; return }
  if (persona.stables === 'advisor') { if ((!P.pens.some((p) => p.stable) || short) && P.cash >= C.stable.priceM + persona.reserve) put(pick(free)); return } // the advisor names the pen that drew most
  if (persona.stables === 'perDollar') for (const p of free.sort((a, b) => stableGain(P, b) - stableGain(P, a))) if (stableGain(P, p) / C.stable.priceM >= 12 && P.cash >= C.stable.priceM) put(p)
}
function adviserPen(P, persona, r) { // short with nothing else to do: the advisor names one animal, as today
  const options = Object.keys(SP).filter((sp) => SP[sp].round <= r && sp !== 'tyrannosaurus')
  const per = (sp) => SP[sp].crowd * NOVELTY[Math.min(2, P.pens.filter((p) => p.species === sp).length)] * (C.penAge[r] ?? 1) / SP[sp].priceM
  const sp = options.sort((a, b) => per(b) - per(a)).find((s) => P.cash - SP[s].priceM >= persona.reserve + 2 + BUILD.station) // the hand counts a station in the price, as for the safari
  const spot = sp && penSpot(P, sp)
  if (spot) { placePen(P, sp, persona.moat && SP[sp].hunter ? 'moat' : 'wire', spot); placeStations(P, 10) }
}

function buildPhase(P, persona, r) {
  const res = persona.reserve
  if (r >= 4) placeAct(P, persona)
  if (persona.pensOnly) { pensOnlyPhase(P, persona, r); buildTowers(P, persona); return }
  const short = P.lastCounted !== undefined && P.lastCounted < C.ask[r] && !P.lastBreaches
  // round 4's thing: the Raptor Safari, the crate of 12 hatching on it
  let g = P.safari
  if (!g && r >= 4) {
    const spot = bestSpot(P, lengths(P, persona, r), persona)
    if (spot) { g = placeSafari(P, spot, 'the advisor names it'); placeStations(P, 10); g.heads += Math.min(C.crate, roomOf(g)); note(P, `the licence's crate: ${C.crate} raptor eggs hatch on it`) }
    else if (!P.noSafari) { P.noSafari = true; note(P, 'no room for the Raptor Safari') }
  }
  if (g && !persona.forgetKept?.()) fixKept(P, g, persona)
  // round 5's: the tyrannosaur (04's headline) and the hunt
  if (r >= 5) {
    const lodgeUp = () => {
      if (!g || g.lodge || P.cash < C.lodge.priceM) return
      const s = besideGate(P, g, 'front')
      if (s) { g.lodge = { ...s, parties: persona.parties, armoury: false, weapons: 0 }; P.cash -= C.lodge.priceM; note(P, `hunting lodge at the safari's front gate, ${persona.parties} parties a day`) }
    }
    const rexUp = () => {
      const rex = P.pens.filter((p) => p.species === 'tyrannosaurus').length
      const armM = (persona.certify === 'lodge' || persona.certify === 'two') && g?.lodge ? C.lodge.certifyM : BUILD.certify
      const need = SP.tyrannosaurus.priceM + RJ.fences.rows[persona.moat ? 'moat' : 'electric'].priceM + armM + 3 * BUILD.weapon + BUILD.station + 2
      const want = rex === 0 && (persona.rex === 'advisor' ? P.cash >= need + persona.reserve : persona.rex === 'pays' ? P.cash >= need : persona.rex === 'rich' ? P.cash >= need + 6 : false)
      if (!want) return
      const spot = penSpot(P, 'tyrannosaurus')
      if (spot) { placePen(P, 'tyrannosaurus', persona.moat ? 'moat' : 'electric', spot); placeStations(P, 10) } else P.noRexSpot = true
    }
    if (persona.rexFirst) { rexUp(); armoury(P, persona); lodgeUp() } else { lodgeUp(); rexUp() } // the careful player reads the letter's headline first
    if (g?.lodge && persona.greedy?.()) g.lodge.parties = C.lodge.maxParties
    armoury(P, persona)
  }
  // short with the safari full: the advisor names the next thing (rule 2: drag the far gate out; then a party more; then a stable)
  let named = false // the advisor names one thing a day
  if (g && short && g.heads >= roomOf(g)) named = extendGround(P, g, C.ground.maxL - g.L) > 0
  if (g?.lodge && short && r >= 5 && g.lodge.parties < C.lodge.maxParties && g.heads >= (g.lodge.parties + 1) * C.lodge.headsPerParty && !named) { named = true; g.lodge.parties++; note(P, `a party more: ${g.lodge.parties} a day`) }
  // round 6's: the ride
  if (r >= 6) saddle(P, persona, short)
  // eggs or a hatchery, then fill the safari to its room
  if (g) {
    if (wantsHatchery(P, persona, g)) addHatchery(P, g)
    if (!persona.forgetEggs?.()) {
      const want = roomOf(g) - g.heads
      buyEggs(P, g, persona.halfEggs?.() ? Math.ceil(want / 2) : want, res)
    }
  }
  if (short && !named && P.r === r && r <= 5 && g && g.heads >= roomOf(g)) adviserPen(P, persona, r)
  if (g) refreshGround(P, g)
  if (uncovered(P).length) placeStations(P, 10)
  buildTowers(P, persona)
}
function armoury(P, persona) {
  const rex = P.pens.filter((p) => p.species === 'tyrannosaurus').length
  if (!rex) return
  const held = () => sum(stationsOf(P).filter((s) => s.armoury), (s) => s.weapons)
  const lodge = P.safari?.lodge
  const certify = (s, price) => { if (!s.armoury && P.cash >= price) { s.armoury = true; P.cash -= price; note(P, `${s.kind ?? 'lodge'} certified as an armoury`) } }
  if (persona.certify === 'lodge' && lodge) certify(lodge, C.lodge.certifyM)
  else if (persona.certify === 'two' && lodge) certify(lodge, C.lodge.certifyM) // the careful player: the lodge first, a station second (below)
  else { const s = P.buildings.find((b) => b.kind === 'station'); if (s) certify(s, BUILD.certify) }
  const arm = stationsOf(P).filter((s) => s.armoury)
  while (held() < 3 * rex && arm.length && P.cash >= BUILD.weapon) { arm[held() % arm.length].weapons++; P.cash -= BUILD.weapon }
  if (persona.certify === 'two' && held() >= 3 * rex && P.cash >= BUILD.certify + persona.reserve) { const s = P.buildings.find((b) => b.kind === 'station' && !b.armoury); if (s && arm.length < 2) certify(s, BUILD.certify) } // the second armoury, the Ice Age's kind, once the Act is met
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
    placeStations(P, 10)
    if (r >= 5) armoury(P, persona)
  }
}

// ------------------------------------------------------------------ the Ice Age and the cut (04 section 8, kept)
function securityKinds(P) {
  const st = stationsOf(P).map(center)
  const nearPath = pathCells(P).every(([x, y]) => st.some(([sx, sy]) => Math.abs(sx - x) + Math.abs(sy - y) <= RJ.iceAge.shortWalkSteps))
  const arm = stationsOf(P).filter((s) => s.armoury).length >= RJ.iceAge.armouries
  const moats = P.pens.every((p) => !SP[p.species].hunter || p.fence === 'moat') && (C.moatPensOnly || !P.safari)
  const kept = P.pens.every((p) => p.kept) && (!P.safari || P.safari.kept)
  return [nearPath, arm, moats, kept].filter(Boolean).length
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
    if (!best) { if (!P.noPlot) note(P, 'no room for the next part of the Ice Age'); P.noPlot = true; return false }
    for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) P.use[id(best.x0 + a, best.y0 + b)] = 'plot'
    P.plots.push([best.x0, best.y0]); P.cash -= RJ.iceAge.stakeM; P.staked = (P.staked ?? 0) + 1
    if (P.plots.length >= P.waitN && !P.cut) { P.cut = snapshot(P, 'part'); note(P, `THE CUT: the click on part ${P.plots.length} of the Ice Age`) }
  }
  return true
}
function snapshot(P, by) {
  return { by, day: P.day, night: nightFacts(P), owned: raptorsOwned(P), heads: { safari: P.safari?.heads ?? 0, pens: sum(P.pens.filter((p) => p.species === RAPTOR), (p) => p.heads) }, where: whereTheyLive(P), stables: P.pens.filter((p) => p.stable).length, tame: P.pens.filter(tame).length }
}
const raptorsOwned = (P) => sum(P.pens.filter((p) => p.species === RAPTOR), (p) => p.heads) + (P.safari?.heads ?? 0)
function whereTheyLive(P) {
  const g = P.safari
  const parts = g && g.heads ? [`${g.heads} on the Raptor Safari (columns ${Math.min(...g.cells.map((c) => c[0]))}-${Math.max(...g.cells.map((c) => c[0]))}, rows ${Math.min(...g.cells.map((c) => c[1]))}-${Math.max(...g.cells.map((c) => c[1]))})`] : []
  for (const p of P.pens.filter((q) => q.species === RAPTOR)) parts.push(`${p.heads} in a raptor pen at ${p.x},${p.y} (${p.out === 'held' ? 'held' : 'out'} at night)`)
  return parts.join('; ')
}

// ------------------------------------------------------------------ the night's facts (the proxy's schema), with 05 rule 12's walk
// Jobs: the safari's far gate always (rule 10), the place nearest the door, then each farthest from those chosen
// (straight lines, as the band measures), five to seven, until the walk is 1,500 m; a place that would take the walk past
// 2,100 m is passed over while another will do. The walk follows the ways: a step on a path, lane or the lit track costs 1,
// a step across grass 3; fences, buildings, water and ridges stop it. A cell is 24 m at night. (Seat C's, kept.)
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
  const g = P.safari
  const places = [
    ...P.pens.flatMap((p) => [p.front, p.back]),
    ...P.buildings.filter((b) => ['yard', 'lab', 'station'].includes(b.kind)).map((b) => doorOf(P, b)),
    ...(g ? [g.back] : []), ...(g?.lodge ? [doorOf(P, g.lodge)] : []),
  ].filter((p) => inside(...p))
  const legTo = (at, j) => g && j === g.back ? [...walkRoute(P, at, g.front), ...g.track.slice().sort((u, v) => Math.hypot(u[0] - g.front[0], u[1] - g.front[1]) - Math.hypot(v[0] - g.front[0], v[1] - g.front[1])).map((c) => id(...c))] : walkRoute(P, at, j)
  const eu = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
  const tourOf = (jobs) => {
    const left = [...jobs], cells = []; let at = door
    while (left.length) { left.sort((u, v) => eu(at, u) - eu(at, v)); const j = left.shift(); cells.push(...legTo(at, j)); at = j }
    cells.push(...walkRoute(P, at, exit))
    return cells
  }
  const chosen = g && !C.noFarJob ? [g.back] : []
  const straight = (jobs) => { let at = door, m = 0; const left = [...jobs]; while (left.length) { left.sort((u, v) => eu(at, u) - eu(at, v)); const j = left.shift(); m += eu(at, j); at = j } return (m + eu(at, exit)) * M }
  const rest0 = places.filter((p) => !chosen.includes(p)).sort((u, v) => eu(door, u) - eu(door, v))
  if (rest0.length) chosen.push(rest0[0])
  while (chosen.length < 7 && !(chosen.length >= 5 && straight(chosen) >= 1500)) {
    const rest = places.filter((p) => !chosen.includes(p))
    if (!rest.length) break
    const far = rest.sort((u, v) => Math.min(...chosen.map((c) => eu(v, c))) - Math.min(...chosen.map((c) => eu(u, c))))
    chosen.push(far.find((p) => straight([...chosen, p]) <= 2100) ?? far.sort((u, v) => straight([...chosen, u]) - straight([...chosen, v]))[0])
  }
  const walk = tourOf(chosen)
  const onWalk = [...new Set(walk)].map(xy)
  const toWalk = (p) => Math.min(...onWalk.map(([x, y]) => Math.hypot(x - p[0], y - p[1]))) * M
  const man = (a, b) => (Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1])) * M
  const packs = []
  for (const p of P.pens) if (p.species === RAPTOR && p.out !== 'held') packs.push({ name: 'raptor pen', raptors: p.heads, ground: 'pen', groundCells: 9, fromDoorM: man(door, p.back), fromWalkM: toWalk(p.back) })
  if (g && g.heads) {
    const n = Math.ceil(g.heads / 2)
    for (let k = 0; k < n; k++) { // pairs 1.5 cells (36 m) either side of the lit track, spread along it (rule 10)
      const t = (k + 0.5) / n, side = k % 2 ? 1.5 : -1.5
      const a = g.track[Math.min(g.track.length - 1, Math.floor(t * g.track.length))]
      const pos = g.dir === 'EW' ? [a[0], a[1] + side] : [a[0] + side, a[1]]
      packs.push({ name: 'Raptor Safari', raptors: Math.min(2, g.heads - 2 * k), ground: 'open', groundCells: (4 * g.L) / n, fromDoorM: man(door, pos), fromWalkM: toWalk(pos) })
    }
  }
  const large = P.pens.filter((p) => LARGE_AT_NIGHT(p.species) && p.fence !== 'moat' && !(C.tameHeld && tame(p))).map((p) => ({ species: p.species, fromDoorM: man(door, p.front), fromWalkM: toWalk(p.front), held: false }))
  const stations = stationsOf(P).map((s) => { const c = center(s); return { fromDoorM: man(door, c), fromWalkM: toWalk(c), armoury: !!s.armoury } })
  return { name: P.name, walkM: Math.round(straight(chosen)), routedM: (walk.length - 1) * M, packs, large, stations, jobs: chosen.length, track: !!g && chosen.includes(g.back), largeNear: large.filter((l) => l.fromWalkM <= 48).length, tameHeld: P.pens.filter(tame).filter((p) => LARGE_AT_NIGHT(p.species)).length }
}

// ------------------------------------------------------------------ playing rounds 4 to 6
function note(P, s) { P.log.push({ day: P.day, r: P.r, s }) }
function play(file, persona, opts = {}) {
  const P = parkOf(file)
  const rng = rngOf(P.seed * 7919 + 17)
  const rr = rngOf(P.seed * 104729) // the seed's rivals: one draw for every player on this seed
  P.step = { 5: C.rivals.lo + rr() * (C.rivals.hi - C.rivals.lo), 6: C.rivals.lo + rr() * (C.rivals.hi - C.rivals.lo) }
  const pz = { ...persona, ...opts }
  if (opts.firstTimer) Object.assign(pz, slipsOf(rng))
  P.waitN = null; P.cut = null; P.pensOnlyR4 = null
  let share = P.grantShare
  P.cash += (C.grant[4] - 40) * share
  for (const r of [4, 5, 6]) {
    P.r = r
    if (r > 4) { P.cash += C.grant[r] * share; P.openTo = Math.max(P.openTo, C.maxX[r]); P.market *= 1 + P.step[r]; note(P, `the letter: the rivals bid eggs up ${Math.round(100 * P.step[r])}%`); offerHatchery(P) }
    const opened = P.day, due = opened + C.days[r]
    P.lastCounted = undefined
    if (r === 6) P.r6end = due
    let outcome = null, extra = 0
    while (!outcome) {
      morning(P)
      buildPhase(P, pz, r)
      if (r === 6) {
        if (P.waitN === null && P.pens.length + (P.safari ? 1 : 0) >= RJ.iceAge.pens) { P.waitN = RJ.iceAge.wait + securityKinds(P); note(P, `the Ice Age opens; the animals wait ${P.waitN} parts`) }
        if (P.waitN !== null && !P.cut) stake(P, pz.stake)
      }
      const d = runDay(P, r)
      P.lastCounted = d.counted; P.lastBreaches = d.breaches.length
      note(P, `day ends: ${d.counted} of ${C.ask[r]} (pens ${Math.round(d.pens)}, safari ${Math.round(d.drive)}, hunt ${Math.round(d.hunt)})${d.breaches.length ? ', breached ' + d.breaches.join(' ') : ''}, $${P.cash.toFixed(1)}M`)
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
    P.record[r] = { outcome, guests: guestsOf(P, r).all, best: P['best' + r] ?? 0, breached: P['breached' + r] ?? [] }
    if (outcome === 'bridge' || outcome === 'missed') { P.misses++; share = P.misses > 1 ? RJ.bridge.secondMissGrantShare : RJ.bridge.nextGrantShare } else share = 1
    if (r === 6 && !P.cut) P.cut = snapshot(P, 'bell')
  }
  // a seed's buy-or-breed score: rounds 4 to 6 met on time, then cash plus half the safari's raptors at the egg's price
  P.score = { met: [4, 5, 6].filter((r) => P.record[r].outcome === 'first').length, money: P.cash + (P.safari?.heads ?? 0) * eggPrice(P) * 0.5 }
  return P
}

// ------------------------------------------------------------------ the first-timer (the follower's choices, people's slips, minutes)
// Minutes are seat C's model, built from the strangers' accounts (research/builder.md section 4; data/README): seconds a
// click, a day watched, a letter read, a first use of each new thing, and lost spells at the rates they lost them. All guesses.
const T = { click: 30, egg: 4, day: 20, letter: 20, learn: { tower: 45, act: 180, safari: 90, eggs: 30, lodge: 60, rex: 90, stable: 45, hatchery: 45, stake: 60, r1: 120, r2: 120, r3: 300 },
  lost: [{ p: 0.35, s: 180 }, { p: 0.25, s: 120 }, { p: 0.15, s: 120 }] }
function slipsOf(rng) {
  return {
    short: () => rng() < 0.5, forgetKept: () => rng() < 0.35, halfEggs: () => rng() < 0.25, greedy: () => rng() < 0.4,
    forgetEggs: () => rng() < 0.2, stableLate: () => rng() < 0.3, slip: () => (rng() < 0.1 ? rng() : 0), skipTower: () => rng() < 0.3,
  }
}
function minutesOf(P, file, rng) {
  const src = fileOf(file)
  const early = src.game.rounds.slice(0, 3)
  const lost = () => sum(T.lost, (l) => (rng() < l.p ? l.s : 0))
  const r13 = sum(early.map((g, i) => T.letter + g.clicks * T.click + g.days * T.day + T.learn[`r${i + 1}`] + (i === 1 ? T.learn.tower + T.click : 0) + lost())) + (rng() < 0.5 ? 600 : 0) // stranger I: 15 min in round 3 finding views; half the first-timers here
  const by = {}
  const CLICK = /^(the Raptor Safari,|the Raptor Safari's far gate|station at|control room|shelter|keeper yard|hunting lodge|\w+ pen \(|tower|hatchery at|stable at|\w+ certified|a party more|sold the)/
  for (const e of P.log) { by[e.r] ??= { clicks: 0, days: 0 }; if (/^day ends/.test(e.s)) by[e.r].days++; else if (CLICK.test(e.s)) by[e.r].clicks++ }
  const hr = P.log.find((e) => /^hatchery at/.test(e.s))?.r
  const learn = { 4: T.learn.act + T.learn.safari + T.learn.eggs, 5: T.learn.lodge + T.learn.rex, 6: T.learn.stable + T.learn.stake }
  if (hr) learn[hr] += T.learn.hatchery
  const r46 = {}
  for (const r of [4, 5, 6]) r46[r] = T.letter + (by[r]?.clicks ?? 0) * T.click + (by[r]?.days ?? 0) * T.day + learn[r] + lost() + (P.eggsByRound?.[r] ?? 0) * T.egg + (r === 6 ? (P.staked ?? 0) * T.click : 0)
  // today's rounds 4 to 6 on the same park, by the same model: the scripted follower's clicks and days (parks/*.json game.rounds),
  // the Act, the tyrannosaur and the stake to learn, and stranger I's 25 minutes on scenes in round 5 for half the first-timers
  const now = src.game.rounds.slice(3, 6)
  const today = sum(now.map((g, i) => T.letter + g.clicks * T.click + g.days * T.day + [T.learn.act, T.learn.rex, T.learn.stake][i] + lost())) + (rng() < 0.5 ? 1500 : 0)
  return { r13: r13 / 60, r4: r46[4] / 60, r5: r46[5] / 60, r6: r46[6] / 60, r46: (r46[4] + r46[5] + r46[6]) / 60, all: (r13 + r46[4] + r46[5] + r46[6]) / 60, today46: today / 60 }
}

// ------------------------------------------------------------------ run
const SEEDS = [...Array(20).keys()].map((k) => k + 1)
const playAll = (players = ['follower', 'optimiser', 'careful', 'pensOnly', 'firstTimer']) => {
  const runs = {}
  for (const who of players) {
    if (who === 'pensOnly') runs[who] = SEEDS.map((s) => play(`follower-${s}`, PERSONAS.pensOnly))
    else if (who === 'firstTimer') runs[who] = SEEDS.map((s) => play(`follower-${s}`, PERSONAS.follower, { firstTimer: true }))
    else runs[who] = SEEDS.map((s) => play(`${who}-${s}`, PERSONAS[who]))
  }
  const nights = {}
  for (const [who, ps] of Object.entries(runs)) nights[who] = ps.map((P) => ({ P, n: nightOf(P.cut.night) }))
  return { runs, nights }
}
const choiceOf = (who) => SEEDS.map((s) => ({ buy: play(`${who}-${s}`, PERSONAS[who], { forceHatch: 'buyer' }), breed: play(`${who}-${s}`, PERSONAS[who], { forceHatch: 'breeder' }) }))
const cmp = (a, b) => (a.score.met !== b.score.met ? a.score.met - b.score.met : a.score.money - b.score.money)
const winsOf = (c) => { const b = c.filter((x) => cmp(x.breed, x.buy) > 0).length, u = c.filter((x) => cmp(x.breed, x.buy) < 0).length; return { b, u, t: c.length - b - u } }

const f0 = (x) => (Number.isFinite(x) ? Math.round(x) : '-')
const f1 = (x) => (Number.isFinite(x) ? x.toFixed(1) : '-')
const mr = (xs, f = f0) => `${f(median(xs))} [${f(Math.min(...xs))}-${f(Math.max(...xs))}]`
const share = (ps, pred) => Math.round((100 * ps.filter(pred).length) / ps.length)
const firstPct = (ps, r) => share(ps, (P) => P.record[r].outcome === 'first')

const logAt = process.argv.indexOf('--log')
if (logAt > 0) {
  const [who, seed] = process.argv[logAt + 1].split('-')
  const P = who === 'firstTimer' ? play(`follower-${seed}`, PERSONAS.follower, { firstTimer: true }) : play(`${who === 'pensOnly' ? 'follower' : who}-${seed}`, PERSONAS[who])
  const n = nightOf(P.cut.night)
  for (const e of P.log) console.log(`  r${e.r} day ${e.day}: ${e.s}`)
  for (let y = 0; y < H; y++) { let r = ''; for (let x = 0; x < W; x++) { const c = id(x, y), u = P.use[c]; r += u === null ? P.terr[c] : { path: '=', lane: '-', both: '+', pen: 'P', ground: 'g', track: 't', bld: 'b', plot: 'p' }[u] } console.log(String(y).padStart(2), r) }
  console.log(JSON.stringify({ walkM: P.cut.night.walkM, jobs: P.cut.night.jobs, packs: P.cut.night.packs.map((p) => [p.name, p.raptors, Math.round(p.fromWalkM)]), inReach: n.inReach, largeNear: P.cut.night.largeNear, where: P.cut.where }))
  process.exit(0)
}

if (process.argv.includes('--ablate')) {
  // Each change the simulation forced, taken back alone (seat A's discipline). Columns: parks at 22 or more in reach
  // (follower/optimiser/careful), the follower's, optimiser's and careful player's rounds 4/5/6 on time, pens-only parks
  // that meet round 4 at all, breeding's wins for follower/optimiser/careful, the follower's median in reach and the
  // first-timer's median lost nights; parks with no land for the safari, and cuts at the bell. A third element patches the scripted players for that row.
  const rowsA = [
    ['the synthesis as written', {}],
    ['seat C: 2.5 raptors a cell of length, no fixed stock', { stock: 0 }],
    ['seat C: the hunt takes at the day\'s end, not at dawn', { huntAtDusk: true }],
    ['seat C: a party takes nothing under 22 (keep 22)', { keep22: true }],
    ['seat C: the hatchery at $10M', { hatchery: { ...BASE.hatchery, priceM: 10 } }],
    ['the hatchery lays 2 a day', { hatchery: { ...BASE.hatchery, perDay: 2 } }],
    ['seat C: own bid 0.5% an egg', { ownBid: 0.005 }],
    ['the far gate not a night job', { noFarJob: true }],
    ['seat C: a safari loses the moat kind', { moatPensOnly: false }],
    ['night judge: tame animals out at night', { tameHeld: false }],
    ['today\'s 30 columns, parcels to 23/25/29', { cols: 30, maxX: { 4: 23, 5: 25, 6: 29 } }],
    ['seat C: 40 columns, parcels to 29/33/39', { cols: 40, maxX: { 4: 29, 5: 33, 6: 39 } }],
    ['round 4 opens to column 26, not 27', { maxX: { 4: 26, 5: 29, 6: 33 } }],
    ['round 4\'s grant as today ($40M)', { grant: { 4: 40, 5: 45, 6: 45 } }],
    ['today\'s asks (1100/1330/1500)', { ask: { 4: 1100, 5: 1330, 6: 1500 } }],
    ['the optimiser drags long, not to the gap', {}, { optimiser: { L: 'long' } }],
    ['seat C: careful waits $6M more, lodge first', {}, { careful: { rex: 'rich', rexFirst: false } }],
  ]
  const PBASE = JSON.parse(JSON.stringify(PERSONAS))
  const out = []
  for (const [label, patch, pz = {}] of rowsA) {
    for (const k of Object.keys(C)) if (!(k in BASE)) delete C[k] // a row's switch (keep22, noFarJob...) must not leak into the next
    Object.assign(C, JSON.parse(JSON.stringify(BASE)), patch); W = C.cols
    for (const k of Object.keys(PERSONAS)) PERSONAS[k] = { ...PBASE[k], ...(pz[k] ?? {}) }
    const { runs, nights } = playAll(['follower', 'optimiser', 'careful', 'pensOnly', 'firstTimer'])
    const floor = ['follower', 'optimiser', 'careful'].map((w) => nights[w].filter((x) => x.n.inReach >= 22).length).join('/')
    const fol = [4, 5, 6].map((r) => firstPct(runs.follower, r)).join('/'), opt = [4, 5, 6].map((r) => firstPct(runs.optimiser, r)).join('/'), car = [4, 5, 6].map((r) => firstPct(runs.careful, r)).join('/')
    const pens = `${runs.pensOnly.filter((P) => P.record[4].outcome !== 'missed').length}`
    const breed = ['follower', 'optimiser', 'careful'].map((w) => winsOf(choiceOf(w)).b).join('/')
    const bell = ['follower', 'optimiser', 'careful'].map((w) => runs[w].filter((P) => P.cut.by === 'bell').length).join('/')
    const land = ['follower', 'optimiser', 'careful'].map((w) => runs[w].filter((P) => P.landless).length).join('/')
    out.push([label, floor, fol, opt, car, pens, land, bell, breed, f0(median(nights.follower.map((x) => x.n.inReach))), f1(median(nights.firstTimer.map((x) => x.n.firstTimer.lostOf100)))])
  }
  Object.assign(C, JSON.parse(JSON.stringify(BASE))); W = C.cols
  const head = ['change taken back alone', 'floor f/o/c', 'follower r4/5/6', 'optimiser r4/5/6', 'careful r4/5/6', 'pens r4 met', 'no land f/o/c', 'bell cuts f/o/c', 'breed wins f/o/c', 'fol reach', 'ft lost']
  const w = head.map((h, i) => Math.max(h.length, ...out.map((r) => String(r[i]).length)))
  for (const r of [head, ...out]) console.log(r.map((c, i) => String(c).padEnd(w[i])).join('  ').trimEnd())
  process.exit(0)
}

const { runs, nights } = playAll()
const choice = { follower: choiceOf('follower'), optimiser: choiceOf('optimiser'), careful: choiceOf('careful') }
const ftMin = runs.firstTimer.map((P) => minutesOf(P, `follower-${P.seed}`, rngOf(P.seed * 31)))

// ------------------------------------------------------------------ the table, against the first five things
const WHO = ['follower', 'optimiser', 'careful', 'pensOnly', 'firstTimer']
const rows = []
const row = (label, f, target) => rows.push([label, ...WHO.map((w) => f(w)), target])
const sec = (s) => rows.push([s, '', '', '', '', '', ''])
sec('1 the floor')
row('  raptors in reach of the walk at the cut', (w) => mr(nights[w].map((x) => x.n.inReach)), '22-34; median 28 or under')
row('  parks under 22 in reach', (w) => `${nights[w].filter((x) => x.n.inReach < 22).length}/20`, 'fol, opt, careful 0')
row('  raptors owned: safari / pens (median)', (w) => `${f0(median(runs[w].map((P) => P.cut.heads.safari)))} / ${f0(median(runs[w].map((P) => P.cut.heads.pens)))}`, 'says where')
row('  safari waits at round 4: no land / no money', (w) => `${runs[w].filter((P) => P.landless).length} / ${runs[w].filter((P) => P.noSafari && !P.landless).length}`, 'no land 0 (04: stuck under 5%)')
row('  walk runs down the safari\'s track', (w) => `${nights[w].filter((x) => x.P.cut.night.track).length}/20`, '')
sec('2 rounds 4 to 6')
row('  r4 / r5 / r6 met at the first deadline, %', (w) => [4, 5, 6].map((r) => firstPct(runs[w], r)).join(' / '), 'follower 60-80; opt 85-95')
row('  best day by the r4 / r5 / r6 deadline', (w) => [4, 5, 6].map((r) => f0(median(runs[w].map((P) => P.record[r].best)))).join(' / '), `asks ${C.ask[4]} / ${C.ask[5]} / ${C.ask[6]}`)
row('  r4 met with pens alone, any day, %', (w) => share(runs[w], (P) => P.pensOnlyR4 === true || (w === 'pensOnly' && P.record[4].outcome !== 'missed')), '0')
row('  tyrannosaur by the cut / no room for one', (w) => `${runs[w].filter((P) => P.pens.some((p) => p.species === 'tyrannosaurus')).length} / ${runs[w].filter((P) => P.noRexSpot).length}`, '20 / 0')
row('  r6 stables / tame at the cut (median)', (w) => `${f0(median(runs[w].map((P) => P.cut.stables)))} / ${f0(median(runs[w].map((P) => P.cut.tame)))}`, 'a ride before the cut')
sec('3 buying eggs against breeding')
rows.push(['  breed wins / buy wins / tie, of 20', ...['follower', 'optimiser', 'careful'].map((w) => { const x = winsOf(choice[w]); return `${x.b} / ${x.u} / ${x.t}` }), '', '', 'neither on every seed'])
row('  hatchery built / eggs bought / bred / hunted', (w) => `${runs[w].filter((P) => P.spent.hatchery).length} / ${f0(median(runs[w].map((P) => P.eggsBought)))} / ${f0(median(runs[w].map((P) => P.eggsBred)))} / ${f0(median(runs[w].map((P) => P.hunted)))}`, '')
row('  a raptor egg at the cut, $M', (w) => mr(runs[w].map((P) => eggPrice(P)), f1), '1.5 as round 4 opens')
sec('4 the first half\'s length (first-timer, the model)')
rows.push(['  minutes: rounds 1-3 / 4-6 / all [10th-90th]', '', '', '', '', `${f0(median(ftMin.map((m) => m.r13)))} / ${f0(median(ftMin.map((m) => m.r46)))} / ${f0(median(ftMin.map((m) => m.all)))} [${f0(pct(ftMin.map((m) => m.all), 0.1))}-${f0(pct(ftMin.map((m) => m.all), 0.9))}]`, '04: 15-25'])
rows.push(['  today\'s rounds 4-6, same model', '', '', '', '', `${f0(median(ftMin.map((m) => m.today46)))} [${f0(pct(ftMin.map((m) => m.today46), 0.1))}-${f0(pct(ftMin.map((m) => m.today46), 0.9))}]`, 'stranger I: 70'])
row('  towers at the cut (parks with one)', (w) => `${sum(runs[w], (P) => P.towers.length)} (${runs[w].filter((P) => P.towers.length).length})`, '')
sec('5 the night (proxy.mjs)')
row('  skilled: first nights lost /100', (w) => mr(nights[w].map((x) => x.n.skilled.lostOf100)), '5 or fewer')
row('  first-timer: first nights lost /100', (w) => mr(nights[w].map((x) => x.n.firstTimer.lostOf100)), '3 to 20')
row('  first-timer men lost, median (mean)', (w) => `${f0(median(nights[w].map((x) => x.n.firstTimer.men)))} (${f1(median(nights[w].map((x) => x.n.firstTimer.menMean)))})`, '1 or 2')
row('  skilled men lost, median', (w) => f0(median(nights[w].map((x) => x.n.skilled.men))), '0 or 1')
row('  kills skilled / first-timer', (w) => `${f0(median(nights[w].map((x) => x.n.skilled.kills)))} / ${f0(median(nights[w].map((x) => x.n.firstTimer.kills)))}`, '6 / 3 or more')
row('  rounds in the park', (w) => mr(nights[w].map((x) => x.n.rounds)), '1.6 a raptor awake')
row('  large animals out / within 48 m of the walk', (w) => `${f0(median(runs[w].map((P) => P.cut.night.large.length)))} / ${mr(runs[w].map((P) => P.cut.night.largeNear))}`, '3-5 out (need.md)')
row('  walk, m', (w) => mr(nights[w].map((x) => x.n.walkM)), '1500-2100')
row('  quiet stretch, s', (w) => mr(nights[w].map((x) => Math.max(x.n.skilled.quietS, x.n.firstTimer.quietS))), '90 or less')
row('  proxy targets met of 12', (w) => mr(nights[w].map((x) => x.n.met)), '')
row('  the cut on round 6\'s day n (part / bell)', (w) => `${f0(median(runs[w].map((P) => P.cut.day - (P.r6end - C.days[6]))))} (${runs[w].filter((P) => P.cut.by === 'part').length}/${runs[w].filter((P) => P.cut.by === 'bell').length})`, 'unpredictable')
row('  careful better off: ft lost, careful < follower', (w) => (w === 'careful' ? `${f1(median(nights.careful.map((x) => x.n.firstTimer.lostOf100)))} < ${f1(median(nights.follower.map((x) => x.n.firstTimer.lostOf100)))}` : ''), '04 section 7')

const head = ['20 seeds, median [range]', 'follower', 'optimiser', 'careful', 'pens only', 'first-timer', 'target']
const w = head.map((h, i) => Math.max(h.length, ...rows.map((r) => String(r[i]).length)))
const line = (r) => r.map((c, i) => String(c).padEnd(w[i])).join('  ').trimEnd()
console.log(line(head)); for (const r of rows) console.log(line(r))
for (const who of ['follower', 'optimiser', 'careful']) {
  const miss = {}
  for (const { n } of nights[who]) for (const t of n.targets) if (t.met === false) miss[t.name] = (miss[t.name] ?? 0) + 1
  console.log(`night targets missed, ${who}: ${Object.entries(miss).map(([k, v]) => `${k} on ${v}`).join('; ') || 'none'}`)
}

// one first-timer's rounds 4 to 6, short
const ft = runs.firstTimer[0]
console.log(`\nA first-timer, seed ${ft.seed} (follower-${ft.seed}'s park), rounds 4 to 6 (minutes: ${f1(ftMin[0].r4)}, ${f1(ftMin[0].r5)}, ${f1(ftMin[0].r6)}):`)
const keep = ft.log.filter((e) => !/^station|^keeper yard|^the letter/.test(e.s))
for (const e of keep) console.log(`  r${e.r} day ${e.day}: ${e.s}`)

if (process.argv.includes('--parks')) {
  for (const who of WHO) for (const { P, n } of nights[who]) console.log(`${who} ${P.name}: owned ${P.cut.owned}, in reach ${n.inReach}, large near ${P.cut.night.largeNear}, walk ${n.walkM} m, ft lost ${f1(n.firstTimer.lostOf100)}; r4-6 ${[4, 5, 6].map((r) => P.record[r].outcome).join(' ')}; ${P.cut.where}`)
}
