// sim.mjs: seat A's simulation of rounds 4 to 6 under 06 as seat A numbers it (round 4, 2026-12-19).
//   node sim.mjs                  the table (20 seeds, four scripted players and a first-timer) and a first-timer's timeline
//   node sim.mjs --ablate         also takes seat A's changes back one at a time (about 40 s)
//   node sim.mjs --seeds 1-5 --trace follower-3 --variant as06 --set ask.4=1300,siteKey=resliced
//   --debug [--n 6], --map, --low print parks, the traced park's map, and parks under the floor
// Stand-alone: Node's fs, the round's research files (../../research/), and the night's proxy. Nothing from src/.
// Every number in C is labelled: [06] written in 06, [04]/[data] from rounds.json, [research] from a research file,
// [guess] mine. A parameter the simulation moved says so with [sim: was X].
import { readFileSync } from 'node:fs'
import { nightOf } from '../../research/night/proxy.mjs'

const RES = new URL('../../research/', import.meta.url)
const DATA = JSON.parse(readFileSync(new URL('data/rounds.json', RES), 'utf8'))
const SP = DATA.species.rows
const FENCE = DATA.fences.rows
const STAR = DATA.stars.starShare.value // [0, .4, .7, 1] [04]
const NOV = DATA.stars.novelty.value // [1, .5, .25] [04]

// ------------------------------------------------------------------ arguments
const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : d }
const [s0, s1] = arg('seeds', '1-20').split('-').map(Number)
const SEEDS = Array.from({ length: (s1 ?? s0) - s0 + 1 }, (_, i) => s0 + i)
const TRACE = arg('trace', 'firstTimer-3')
const VARIANT = arg('variant', 'seatA') // 'seatA' (the design), 'as06' (06's order) or 'as06guesses' (06's order and seat A's first guesses)

// ------------------------------------------------------------------ the rules' numbers
const C = {
  // 06 rule 1: the rival's letter at the end of round 3; every pen draws this share of the round before's.
  decay: 0.75, // [06 guess, kept]
  ask: { 4: 1400, 5: 1925, 6: 2000 }, // [sim: was 1100, 1330, 1500 (data)]
  days: { 4: 3, 5: 3, 6: 3 }, // [data; sim: round 5 was 2]
  grant: { 4: 15, 5: 45, 6: 45 }, // [data]; round 4's is paid in the parks' cash: seat A adds $15M to it [sim: was +0]
  // 06 rule 7: the site grows. Parcels by round as [first column, last column]; the site is W columns by 20 rows.
  site: {
    today: { W: 30, parcels: { 4: [20, 21], 5: [22, 23], 6: [24, 29] } }, // [data]
    resliced: { W: 30, parcels: { 4: [20, 23], 5: [24, 26], 6: [27, 29] } }, // [guess] the same site cut otherwise
    grown: { W: 38, parcels: { 4: [20, 25], 5: [26, 31], 6: [32, 37] } }, // [guess; sim: was 30 columns] seat A's rule 7
  },
  siteKey: 'grown',
  // 05 rule 12 as seat A amends it: a ground's way through is a stretch of the walk, its raptors sleep 12 to 36 m off it.
  // depthM null is rule 12 unamended: the walk passes the gate only and the pack spreads over the ground's length.
  groundWalk: { fromWalkM: 12, depthM: 24 }, // [guess]
  // 06 rule 2: a ground. Seat A: a strip 4 cells wide, dragged by its length; the way through runs down its middle and
  // guests see 2 cells either side of it, so every cell counts toward the crowding point.
  ground: { width: 4, minLen: 4, maxLen: 10, cellM: 0.25, handLen: { safari: 8, hunt: 5, ride: 6 } }, // [guess] handLen: the length the hand offers first
  cellsPerHead: { raptor: 2, grazer: 4 }, // [guess] 2 a raptor is the night's roomy pairs (need.md table D)
  // Guests a day for each animal on a ground at three stars, first ground of its kind (a raptor pen is 240 for 6: 40).
  perHead: { safari: 40, hunt: 60, rideTame: 50, rideWild: 12 }, // [guess]
  piece: { safari: 2, hunt: 8, ride: 6 }, // [guess] the track, the lodge, the stable ($M)
  pieceUpkeep: { safari: 0, hunt: 0.4, ride: 0.4 }, // [guess]
  hunt: { per: 5 }, // [guess] a hunt takes one raptor a day for every 5 on its ground, at least 1
  tameDays: 2, // [guess] 06's "some days"
  egg: { raptor: 1.5, grazer: 4, rise: [0.1, 0.6], ownBid: 0.03 }, // [guess; sim: raptor was 2.5, grazer 5, ownBid 0.01] $M a head; rivals' rise each round by seed
  hatchery: { priceM: 12, upkeepM: 0.4, perDay: 2, roundFrom: 5 }, // [guess; sim: price was 10, round 6]
  arrives: { 4: ['safari'], 5: ['hunt'], 6: ['ride'] }, // [sim: was 06 rule 3's 4 safari, 5 hunt and ride, 6 none]
  sellShare: 0.5, // [04's sale] surplus hatchlings sell at half the egg price
  lodgeCertifyM: 4, // [guess] 06's "cheap way to meet s.11": half a station's $8M
  station: { priceM: 8, upkeepM: 0.4, coverCells: 10 }, // [data]
  yard: { priceM: 6, upkeepM: 0.4 }, // [data]
  control: 4, shelter: 6, // [data]
  armoury: { certifyM: 8, weaponM: 1, upkeepM: 0.4 }, // [data]
  ice: { pens: 6, parts: 7, wait: 3, stakeM: 0.5 }, // [data]
  floor: 22, ceiling: 40, // [research] need.md section 2: 22 in reach for 6 kills; over 40, over 20 nights lost of 100
  slip: 0.1, // [data] FB_PLAYERS.peopleSlipShare, a placing click in ten
}
for (const kv of (arg('set', '') || '').split(',').filter(Boolean)) { // tuning: --set ask.5=1550,egg.ownBid=0.03
  const [path, v] = kv.split('='), ks = path.split('.')
  let o = C; for (const k of ks.slice(0, -1)) o = o[k]
  o[ks.at(-1)] = v === 'null' ? null : Number.isNaN(Number(v)) ? v : Number(v)
}
if (VARIANT === 'as06') Object.assign(C, { arrives: { 4: ['safari'], 5: ['hunt', 'ride'], 6: [] }, hatchery: { ...C.hatchery, roundFrom: 6 } })
if (VARIANT === 'as06guesses') Object.assign(C, { arrives: { 4: ['safari'], 5: ['hunt', 'ride'], 6: [] }, hatchery: { ...C.hatchery, roundFrom: 6, priceM: 10 }, ask: { 4: 1100, 5: 1330, 6: 1500 }, grant: { ...C.grant, 4: 0 }, egg: { ...C.egg, raptor: 2.5, grazer: 5, ownBid: 0.01 } })

// ------------------------------------------------------------------ randomness
function rngOf(str) {
  let h = 2166136261
  for (const ch of str) h = Math.imul(h ^ ch.charCodeAt(0), 16777619)
  let a = h >>> 0
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}

// ------------------------------------------------------------------ land
const FREE = new Set(['.', 'f'])
const PUBLIC = new Set(['=', '+', 't']) // guest path, underpass, a ground's way through
const WORK = new Set(['y', 's', 'a', 'c', 'l', '-', '+']) // 04: lanes, yards, stations, armouries, control room (and the lab)
const PENLIKE = new Set(['G', 'S', 'T', 'D', 'F', 'R', 'X', 'P', 'g', 't', 'p'])
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]]
const H = 20
const at = (P, x, y) => (x < 0 || y < 0 || x >= P.W || y >= H ? '#' : P.g[y * P.W + x])
const put = (P, x, y, ch) => { P.g[y * P.W + x] = ch }

function distFrom(P, isSource, passable) {
  const n = P.W * H, d = new Int16Array(n).fill(-1), q = []
  for (let i = 0; i < n; i++) if (isSource(P.g[i])) { d[i] = 0; q.push(i) }
  for (let k = 0; k < q.length; k++) {
    const i = q[k], x = i % P.W, y = (i - x) / P.W
    for (const [dx, dy] of DIRS) {
      const X = x + dx, Y = y + dy
      if (X < 0 || Y < 0 || X >= P.W || Y >= H) continue
      const j = Y * P.W + X
      if (d[j] >= 0 || !passable(P.g[j])) continue
      d[j] = d[i] + 1; q.push(j)
    }
  }
  return d
}
function maps(P) {
  if (P._maps) return P._maps
  P._maps = {
    path: distFrom(P, (c) => PUBLIC.has(c), (c) => FREE.has(c) || c === '-' || c === '~'), // under a lane, over water by a bridge
    yard: distFrom(P, (c) => c === 'y' || c === 'l', (c) => FREE.has(c) || c === '-' || c === '+' || c === '=' || c === '~'),
  }
  return P._maps
}
const dirty = (P) => { P._maps = null }

/** Ring cells of a rectangle (orthogonal neighbours of its edge, no corners). */
function ringOf(x0, y0, w, h) {
  const r = []
  for (let x = x0; x < x0 + w; x++) r.push([x, y0 - 1], [x, y0 + h])
  for (let y = y0; y < y0 + h; y++) r.push([x0 - 1, y], [x0 + w, y])
  return r
}
function rectFree(P, x0, y0, w, h, open = false) {
  if (x0 < 0 || y0 < 0 || x0 + w - 1 > P.openTo || y0 + h > H) return false
  for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) { const c = at(P, x, y); if (open ? c !== '.' : !FREE.has(c)) return false }
  return true
}
function noTouch(P, x0, y0, w, h) {
  for (let y = y0 - 1; y <= y0 + h; y++) for (let x = x0 - 1; x <= x0 + w; x++) {
    if (x >= x0 && x < x0 + w && y >= y0 && y < y0 + h) continue
    if (PENLIKE.has(at(P, x, y))) return false
  }
  return true
}
function worksNear(P, x, y, r = 2) {
  for (let Y = y - r; Y <= y + r; Y++) for (let X = x - r; X <= x + r; X++) if (WORK.has(at(P, X, Y))) return true
  return false
}
/** Where a pen or ground of this rectangle would stand: its gate (front) on the path, stars, the link's price. */
function siteOf(P, x0, y0, w, h, reach) {
  const m = maps(P)
  let gate = null, best = 1e9, kept = false
  for (const [x, y] of ringOf(x0, y0, w, h)) {
    if (x < 0 || y < 0 || x >= P.W || y >= H) continue
    const i = y * P.W + x, d = m.path[i]
    if (d >= 0 && d < best) { best = d; gate = [x, y] }
    const k = m.yard[i]
    if (k >= 0 && k <= reach) kept = true
  }
  if (!gate) return null
  const unspoilt = !worksNear(P, gate[0], gate[1])
  // s.7: the hand shows a red ring when the new way would lie beyond every station's 500 m; a station then costs $8M more
  const far = [[x0, y0], [x0 + w - 1, y0], [x0, y0 + h - 1], [x0 + w - 1, y0 + h - 1], gate]
  const st = P.round >= 4 ? stationsOf(P) : []
  const covered = !st.length || far.every(([x, y]) => st.some((b) => (b.x + 1 - x - 0.5) ** 2 + (b.y + 1 - y - 0.5) ** 2 <= C.station.coverCells ** 2))
  const extraM = covered ? 0 : C.station.priceM
  return { x: x0, y: y0, w, h, gate, link: best, linkM: best * 0.2, extraM, covered, kept, unspoilt, stars: 1 + (kept ? 1 : 0) + (unspoilt ? 1 : 0) }
}
function placesFor(P, w, h, reach) {
  const m = maps(P), key = `${w},${h},${reach}`
  m.places ??= {}
  if (m.places[key]) return m.places[key].slice()
  const out = []
  for (let y0 = 0; y0 + h <= H; y0++) for (let x0 = 0; x0 + w - 1 <= P.openTo; x0++) {
    if (!rectFree(P, x0, y0, w, h) || !noTouch(P, x0, y0, w, h)) continue
    const s = siteOf(P, x0, y0, w, h, reach)
    if (s) out.push(s)
  }
  m.places[key] = out
  return out.slice()
}
/** Lay the guest path from a gate to the nearest path, cell by cell, down the distance map. */
function layLink(P, gate) {
  let [x, y] = gate
  const m = maps(P)
  let d = m.path[y * P.W + x]
  while (d > 0) {
    if (FREE.has(at(P, x, y)) || at(P, x, y) === '~') put(P, x, y, '=')
    else if (at(P, x, y) === '-') put(P, x, y, '+')
    let moved = false
    for (const [dx, dy] of DIRS) {
      const X = x + dx, Y = y + dy
      if (X < 0 || Y < 0 || X >= P.W || Y >= H) continue
      const e = m.path[Y * P.W + X]
      if (e === d - 1 || (e === 0 && d === 1) || (d === 1 && PUBLIC.has(at(P, X, Y)))) { x = X; y = Y; d = d - 1; moved = true; break }
    }
    if (!moved) break
  }
  dirty(P)
}
function buildingSpots(P, score) {
  let best = null
  for (let y0 = 0; y0 + 2 <= H; y0++) for (let x0 = 0; x0 + 1 <= P.openTo; x0++) {
    if (!rectFree(P, x0, y0, 2, 2, true)) continue
    const s = score(x0, y0)
    if (s !== null && (!best || s > best.s)) best = { x: x0, y: y0, s }
  }
  return best
}
function fill(P, x0, y0, w, h, ch) { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) put(P, x, y, ch); dirty(P) }
const fronts = (P) => [...P.pens.map((p) => p.front), ...P.grounds.map((g) => g.gate)]
function spoilCount(P, x0, y0, w = 2, h = 2) {
  let n = 0
  for (const f of fronts(P)) if (f && f[0] >= x0 - 2 && f[0] <= x0 + w + 1 && f[1] >= y0 - 2 && f[1] <= y0 + h + 1) n++
  return n
}
/** After a work is placed: every front within 2 cells loses its unspoilt star; after a yard: kept is read again. */
function restar(P, cells = []) {
  dirty(P)
  const m = maps(P)
  for (const t of [...P.pens, ...P.grounds]) {
    const f = t.front ?? t.gate
    if (f && cells.some(([x, y]) => Math.abs(x - f[0]) <= 2 && Math.abs(y - f[1]) <= 2)) t.unspoilt = false
    if (!t.kept && t.reach) for (const [x, y] of ringOf(t.x, t.y, t.w, t.h)) { const k = m.yard[y * P.W + x]; if (k >= 0 && k <= t.reach) { t.kept = true; break } }
  }
}

// ------------------------------------------------------------------ the park
function startPark(file, player, siteKey) {
  const s = file.end3, site = C.site[siteKey]
  const W = site.W
  const P = {
    name: `${player}-${file.source.seed}`, player, seed: file.source.seed, W, site, siteKey,
    g: new Array(W * H), openTo: Math.max(s.land.openTo, site.parcels[4][1]), cash: s.cashM, day: s.day, round: 4,
    pens: [], grounds: [], blds: [], counted: 0, log: [], hunted: 0, bred: 0, boughtEggs: 0, sold: 0,
    egg: { raptor: C.egg.raptor, grazer: C.egg.grazer }, grantShare: 1, parts: [], cut: null, outcomes: {},
    tourM: s.animals.night05?.tourM ?? 1600, minutes: 0, timeline: [], spent: {}, eggAt: {},
  }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) P.g[y * W + x] = x < 30 ? s.map[y][x] : '.'
  P.cash += C.grant[4] * s.grantPaidM / 40 // the licence's larger grant, cut as the parks' was after a bridge or a miss
  const xy = (c) => [c % 30, Math.floor(c / 30)]
  for (const p of s.pens) P.pens.push({
    name: p.name, species: p.species, x: p.x, y: p.y, w: p.side, h: p.side, fence: p.fence, nth: p.nth,
    seen: p.seen, kept: p.kept, unspoilt: p.unspoilt, front: xy(p.front), reach: SP[p.species].reach, out: p.outAtNight, old: true,
  })
  for (const b of s.buildings) P.blds.push({ kind: b.kind, x: b.x, y: b.y, armoury: !!b.armoury })
  // rivals' bids: how much the egg price rises as each of rounds 5 and 6 opens, the same for every player on a seed
  const r = rngOf(`eggs-${file.source.seed}`)
  P.rise = { 5: C.egg.rise[0] + r() * (C.egg.rise[1] - C.egg.rise[0]), 6: C.egg.rise[0] + r() * (C.egg.rise[1] - C.egg.rise[0]) }
  return P
}
const starsOf = (t) => (t.seen === false ? 0 : 1 + (t.kept ? 1 : 0) + (t.unspoilt ? 1 : 0))
const penGuests = (p) => SP[p.species].crowd * STAR[starsOf(p)] * NOV[Math.min(p.nth, 3) - 1] * FENCE[p.fence].view
const capOf = (g) => Math.floor((g.w * g.h) / (g.use === 'ride' ? C.cellsPerHead.grazer : C.cellsPerHead.raptor))
function groundGuests(P, g, k, ahead = 0) {
  const n = Math.min(g.heads, capOf(g)), share = STAR[starsOf(g)] * NOV[Math.min(k, 2)]
  if (g.use === 'ride') {
    const tame = g.kept ? g.ages.filter((a) => a + ahead >= C.tameDays).length : 0
    const t = Math.min(tame, n)
    return share * (t * C.perHead.rideTame + (n - t) * C.perHead.rideWild)
  }
  const heads = g.use === 'hunt' ? Math.max(0, n - ahead * huntUse(g)) : n
  return share * heads * C.perHead[g.use]
}
const huntUse = (g) => (g.heads > 0 ? Math.max(1, Math.floor(g.heads / C.hunt.per)) : 0)
function guestsOf(P, ahead = 0) {
  const dec = C.decay ** (P.round - 3)
  let pens = 0
  for (const p of P.pens) pens += penGuests(p) * dec
  let grounds = 0
  const k = {}
  for (const g of P.grounds) { k[g.use] = (k[g.use] ?? -1) + 1; grounds += groundGuests(P, g, k[g.use], ahead) }
  return { pens, grounds, all: pens + grounds }
}
const has = (P, kind) => P.blds.some((b) => b.kind === kind)
const stationsOf = (P) => P.blds.filter((b) => b.kind === 'station' || b.kind === 'lodge')
function uncovered(P) {
  const st = stationsOf(P), out = []
  for (let y = 0; y < H; y++) for (let x = 0; x < P.W; x++) {
    if (!PUBLIC.has(at(P, x, y))) continue
    if (!st.some((b) => (b.x + 1 - x - 0.5) ** 2 + (b.y + 1 - y - 0.5) ** 2 <= C.station.coverCells ** 2)) out.push([x, y])
  }
  return out
}
const tyrants = (P) => P.pens.filter((p) => p.species === 'tyrannosaurus')
const weapons = (P) => P.blds.reduce((s, b) => s + (b.weapons ?? 0), 0)
function breaches(P) {
  const out = []
  if (P.round < 4) return out
  const c = P.blds.find((b) => b.kind === 'control')
  if (!c) out.push('s4')
  if (uncovered(P).length) out.push('s7')
  const h = P.blds.find((b) => b.kind === 'shelter')
  if (!h || (c && Math.hypot(h.x - c.x, h.y - c.y) < 10)) out.push('s14')
  if (P.round >= 5 && tyrants(P).some((p) => p.fence === 'wire')) out.push('s9')
  if (P.round >= 5 && weapons(P) < 3 * tyrants(P).length) out.push('s11')
  return out
}
function upkeepOf(P) {
  let u = 0
  for (const b of P.blds) u += ({ yard: C.yard.upkeepM, station: C.station.upkeepM, lodge: C.pieceUpkeep.hunt, stable: C.pieceUpkeep.ride, hatchery: C.hatchery.upkeepM })[b.kind] ?? 0
  return u + P.blds.filter((b) => b.armoury).length * C.armoury.upkeepM
}
function breakoutBill(P) {
  let e = 0
  for (const p of P.pens) e += SP[p.species].menace * FENCE[p.fence].risk * (p.kept ? 1 : 2)
  for (const g of P.grounds) if (g.use !== 'ride') e += 0.06 * 0.5 * (g.kept ? 1 : 2)
  return e * 3 // [guess] a bill of about $3M a breakout, 04's $1M + $0.15M a step on a 13-step walk
}
const spend = (P, m, what) => { P.cash -= m; P.spent[what] = (P.spent[what] ?? 0) + m }

// ------------------------------------------------------------------ acts (each returns false if it cannot be done)
const WORKS_KIND = new Set(['control', 'station', 'yard'])
function placeBuilding(P, kind, score, extra = {}) {
  const b = buildingSpots(P, score)
  if (!b) return null
  const ch = { control: 'c', station: 's', shelter: 'h', yard: 'y', lodge: 'L', stable: 'B', hatchery: 'H' }[kind]
  fill(P, b.x, b.y, 2, 2, ch)
  const bld = { kind, x: b.x, y: b.y, armoury: false, weapons: 0, ...extra }
  P.blds.push(bld)
  restar(P, WORKS_KIND.has(kind) ? [[b.x, b.y], [b.x + 1, b.y], [b.x, b.y + 1], [b.x + 1, b.y + 1]] : [])
  return bld
}
const centreOfPens = (P) => { const n = P.pens.length; return [P.pens.reduce((s, p) => s + p.x, 0) / n, P.pens.reduce((s, p) => s + p.y, 0) / n] }
function actControl(P) {
  const [cx, cy] = centreOfPens(P)
  if (P.cash < C.control) return false
  const b = placeBuilding(P, 'control', (x, y) => -spoilCount(P, x, y) * 50 - Math.hypot(x - cx, y - cy))
  if (b) spend(P, C.control, 'act')
  return !!b
}
function actShelter(P) {
  const c = P.blds.find((b) => b.kind === 'control')
  if (!c || P.cash < C.shelter) return false
  const b = placeBuilding(P, 'shelter', (x, y) => (Math.hypot(x - c.x, y - c.y) >= 10 ? -spoilCount(P, x, y) * 50 - Math.hypot(x - c.x, y - c.y) * 0.1 : null))
  if (b) spend(P, C.shelter, 'act')
  return !!b
}
function actStation(P, careful = false) {
  const un = uncovered(P)
  if (P.cash < C.station.priceM) return false
  const b = placeBuilding(P, 'station', (x, y) => {
    let n = 0
    for (const [ux, uy] of un) if ((x + 1 - ux - 0.5) ** 2 + (y + 1 - uy - 0.5) ** 2 <= C.station.coverCells ** 2) n++
    if (!n && un.length) return null
    return n * 10 - spoilCount(P, x, y) * (careful ? 200 : 25)
  })
  if (b) { spend(P, C.station.priceM, 'act'); return true }
  // nowhere free: the advisor offers the move (04 section 3 item 9). The pen nearest the uncovered way moves out for $1M
  // and the station takes its ground; the pen goes to the best free place, or is sold for half when none is left.
  const [ux, uy] = un[0]
  const pen = P.pens.filter((p) => !p.moved).sort((a, b) => Math.hypot(a.x - ux, a.y - uy) - Math.hypot(b.x - ux, b.y - uy))[0]
  if (!pen || Math.hypot(pen.x - ux, pen.y - uy) > C.station.coverCells - 2 || P.cash < C.station.priceM + 1) return false
  fill(P, pen.x, pen.y, pen.w, pen.h, '.')
  const b2 = placeBuilding(P, 'station', (x, y) => (x >= pen.x && y >= pen.y && x + 1 < pen.x + pen.w && y + 1 < pen.y + pen.h ? 0 : null))
  if (!b2) { fill(P, pen.x, pen.y, pen.w, pen.h, 'P'); return false }
  spend(P, C.station.priceM + 1, 'act')
  P.pens.splice(P.pens.indexOf(pen), 1)
  const sp = SP[pen.species], spots = placesFor(P, sp.side, sp.side, sp.reach)
  if (spots.length) {
    const s2 = bestStars(spots)
    fill(P, s2.x, s2.y, s2.w, s2.h, 'P'); layLink(P, s2.gate)
    P.pens.push({ ...pen, x: s2.x, y: s2.y, front: s2.gate, kept: s2.kept, unspoilt: s2.unspoilt, moved: true })
  } else P.cash += sp.priceM * 0.5
  restar(P)
  return true
}
function actYardFor(P, t) {
  if (P.cash < C.yard.priceM) return false
  const b = placeBuilding(P, 'yard', (x, y) => {
    const d = Math.min(...ringOf(t.x, t.y, t.w, t.h).map(([a, c]) => Math.abs(a - x) + Math.abs(c - y)))
    return d <= t.reach - 2 ? -spoilCount(P, x, y) * 100 - d : null
  })
  if (b) spend(P, C.yard.priceM, 'yard')
  return !!b && t.kept
}
function buyEggs(P, kind, n) {
  let cost = 0
  for (let i = 0; i < n; i++) { cost += P.egg[kind]; P.egg[kind] *= 1 + C.egg.ownBid }
  spend(P, cost, 'eggs'); P.boughtEggs += n
  return cost
}
const eggCost = (P, kind, n) => { let c = 0, p = P.egg[kind]; for (let i = 0; i < n; i++) { c += p; p *= 1 + C.egg.ownBid } return c }
/** A ground: dragged as a strip 4 wide and `len` long, its fence, gate, link and way through laid by themselves. */
function groundPlan(P, use, len, pick) {
  const reach = use === 'ride' ? 14 : 10
  const all = [...placesFor(P, len, C.ground.width, reach), ...placesFor(P, C.ground.width, len, reach)]
  if (!all.length) return null
  return pick(all)
}
function cellsInParcel(P, s) { const [a] = P.site.parcels[P.round]; return s.x + s.w - 1 >= a }
function actGround(P, use, plan, fillShare = 1) {
  const kind = use === 'ride' ? 'grazer' : 'raptor'
  const g = { use, x: plan.x, y: plan.y, w: plan.w, h: plan.h, gate: plan.gate, kept: plan.kept, unspoilt: plan.unspoilt, reach: use === 'ride' ? 14 : 10, heads: 0, ages: [], hatchery: false, built: P.day }
  const fixed = plan.w * plan.h * C.ground.cellM + C.piece[use] + plan.linkM
  let n = Math.floor(capOf(g) * fillShare)
  while (n > 0 && fixed + plan.extraM + eggCost(P, kind, n) > P.cash) n--
  if (n < 4) return null // stocked as far as the cash goes; the rest comes in later phases
  fill(P, plan.x, plan.y, plan.w, plan.h, 'g')
  // the way through, down the middle along the length
  if (plan.w >= plan.h) for (let x = plan.x; x < plan.x + plan.w; x++) put(P, x, plan.y + 1, 't')
  else for (let y = plan.y; y < plan.y + plan.h; y++) put(P, plan.x + 1, y, 't')
  layLink(P, plan.gate)
  spend(P, plan.w * plan.h * C.ground.cellM + C.piece[use] + plan.linkM, 'grounds')
  buyEggs(P, kind, n)
  g.heads = n; g.ages = Array(n).fill(0)
  P.grounds.push(g)
  if (use === 'hunt') { // the lodge stands at the ground's gate; it is a station (s.7) and holds racks
    const lodge = { kind: 'lodge', x: plan.gate[0], y: plan.gate[1], armoury: false, weapons: 0, ground: g }
    P.blds.push(lodge); g.lodge = lodge
  }
  if (use === 'ride') P.blds.push({ kind: 'stable', x: plan.gate[0], y: plan.gate[1], ground: g })
  restar(P)
  return g
}
function restock(P, g, share = 1) {
  const kind = g.use === 'ride' ? 'grazer' : 'raptor'
  const want = Math.floor(capOf(g) * share) - g.heads
  if (want <= 0) return 0
  let n = want
  while (n > 0 && eggCost(P, kind, n) > P.cash) n--
  if (n <= 0) return 0
  buyEggs(P, kind, n)
  g.heads += n; g.ages.push(...Array(n).fill(0))
  return n
}
function actHatchery(P, g) {
  if (P.cash < C.hatchery.priceM || g.hatchery) return false
  spend(P, C.hatchery.priceM, 'hatchery')
  g.hatchery = true
  P.blds.push({ kind: 'hatchery', x: g.x, y: g.y, ground: g })
  return true
}
function actPen(P, species, pick, fence = 'wire') {
  const sp = SP[species]
  const all = placesFor(P, sp.side, sp.side, sp.reach)
  if (!all.length) return null
  const s = pick(all)
  const cost = sp.priceM + FENCE[fence].priceM + s.linkM
  if (P.cash < cost) return null
  fill(P, s.x, s.y, s.w, s.h, 'P')
  layLink(P, s.gate)
  spend(P, cost, 'pens')
  const nth = P.pens.filter((p) => p.species === species).length + 1
  const pen = { name: `${species}-${nth}`, species, x: s.x, y: s.y, w: s.w, h: s.h, fence, nth, seen: true, kept: s.kept, unspoilt: s.unspoilt, front: s.gate, reach: sp.reach, out: outOf(species, fence, s.kept) }
  P.pens.push(pen)
  restar(P)
  return pen
}
function outOf(species, fence, kept) {
  if (fence === 'moat') return 'held'
  if (fence === 'electric') return 'out'
  const st = SP[species].nightStrength + (kept ? 0 : 1)
  return st > 1 ? 'out' : st === 1 ? (SP[species].getsOutOnTie ? 'out' : 'tie') : 'held'
}
function certify(P, b) {
  const price = (b.kind === 'lodge' ? C.lodgeCertifyM : C.armoury.certifyM) + 3 * C.armoury.weaponM
  if (P.cash < price) return false
  spend(P, price, 'act'); b.armoury = true; b.weapons = 3
  return true
}

// ------------------------------------------------------------------ the day
function runDay(P) {
  const g = guestsOf(P)
  const br = breaches(P)
  P.counted = br.length ? 0 : Math.round(g.all)
  P.guests = Math.round(g.all)
  P.cash += g.all * 0.012 - upkeepOf(P) - breakoutBill(P)
  for (const G of P.grounds) {
    if (G.use === 'hunt') { const u = Math.min(G.heads, huntUse(G)); G.heads -= u; P.hunted += u; G.ages.splice(0, u) }
    if (G.use === 'ride' && G.kept) G.ages = G.ages.map((a) => a + 1)
    if (G.hatchery && G.kept && G.heads >= 2) {
      const room = Math.max(0, capOf(G) - G.heads), born = C.hatchery.perDay, kept = Math.min(room, born)
      G.heads += kept; G.ages.push(...Array(kept).fill(0)); P.bred += kept
      const sold = born - kept
      if (sold) { P.cash += sold * P.egg.raptor * C.sellShare; P.sold += sold }
    }
  }
  P.day++
}

// ------------------------------------------------------------------ the players
// Each build phase a player acts until it has nothing it wants. `want(P)` is guests it aims at by the deadline.
const projected = (P, ahead) => (breaches(P).length ? 0 : guestsOf(P, ahead).all)
const bestStars = (all) => all.sort((a, b) => b.stars - a.stars || a.linkM + a.extraM - b.linkM - b.extraM)[0]
const PENS_BY_ROUND = (r) => Object.keys(SP).filter((s) => SP[s].round <= r)

/** Do an act; if the park is then out of s.7 and no station can mend it, undo it (the hand showed the red ring). */
function tryAct(P, style, fn) {
  const keep = structuredClone({ g: P.g, pens: P.pens, grounds: P.grounds, blds: P.blds, cash: P.cash, spent: P.spent, egg: P.egg, boughtEggs: P.boughtEggs })
  const out = fn()
  if (!out) return out
  fixAct(P, style)
  if (!breaches(P).includes('s7')) return out
  Object.assign(P, keep); dirty(P)
  if (style === 'firstTimer') (P.s7Lost ??= {})[P.round] = true
  return null
}
function fixAct(P, style) {
  let guard = 0
  while (guard++ < 12) {
    const br = breaches(P)
    if (!br.length) break
    if (br.includes('s4')) { if (!actControl(P)) break; continue }
    if (br.includes('s14')) { if (!actShelter(P)) break; continue }
    if (br.includes('s7')) { if (!actStation(P, style === 'careful')) break; continue }
    if (br.includes('s9')) { for (const t of tyrants(P)) if (t.fence === 'wire') { const m = style === 'careful' ? 'moat' : 'electric'; spend(P, FENCE[m].priceM, 'act'); t.fence = m; t.out = outOf(t.species, m, t.kept) } continue }
    if (br.includes('s11')) {
      const lodge = P.blds.find((b) => b.kind === 'lodge' && !b.armoury)
      const st = P.blds.find((b) => b.kind === 'station' && !b.armoury)
      const tgt = style !== 'careful' && lodge ? lodge : st ?? lodge
      if (!tgt || !certify(P, tgt)) break
      continue
    }
    break
  }
  if (style === 'careful' && P.round >= 5 && P.blds.filter((b) => b.armoury).length < 2) {
    const st = P.blds.find((b) => (b.kind === 'station' || b.kind === 'lodge') && !b.armoury)
    if (st && P.cash > 20) certify(P, st)
  }
  if (style === 'careful' && P.round === 4 && !P.extraStation && P.cash > 20) { P.extraStation = true; actStation(P, true) }
}

/** The best new ground of a kind, sized to the gap the player wants to close (the advisor names the size). */
function groundFor(P, use, gap, pick, maxLen = C.ground.maxLen, sized = true) {
  if (!sized) { for (let L = C.ground.handLen[use]; L >= C.ground.minLen; L--) { const p = groundPlan(P, use, L, pick); if (p) return p } return null }
  const per = use === 'ride' ? C.perHead.rideTame / C.cellsPerHead.grazer : C.perHead[use] / C.cellsPerHead.raptor
  const nth = P.grounds.filter((g) => g.use === use).length
  const perCell = per * NOV[Math.min(nth, 2)]
  let len = Math.ceil(gap / (perCell * C.ground.width * 0.85))
  len = Math.max(C.ground.minLen, Math.min(maxLen, len))
  for (let L = len; L >= C.ground.minLen; L--) { const p = groundPlan(P, use, L, pick); if (p) return p }
  return null
}
function stake(P, k) {
  for (let i = 0; i < k && P.parts.length < C.ice.parts && !P.cut; i++) {
    // the part the click would place: a 3 by 3 beside the last
    let spot = null
    const cands = []
    for (let y0 = 0; y0 + 3 <= H; y0++) for (let x0 = 0; x0 + 2 <= P.openTo; x0++) {
      if (!rectFree(P, x0, y0, 3, 3)) continue
      if (P.parts.length && !P.parts.some((q) => (Math.abs(q.x - x0) === 3 && q.y === y0) || (Math.abs(q.y - y0) === 3 && q.x === x0))) continue
      cands.push({ x: x0, y: y0, s: x0 * 2 - spoilCount(P, x0, y0, 3, 3) * 10 })
    }
    if (!cands.length) { P.iceStuck = true; return }
    spot = cands.sort((a, b) => b.s - a.s)[0]
    const N = waitOf(P)
    if (P.parts.length + 1 >= N) { snapshotCut(P, 'part', N); return }
    fill(P, spot.x, spot.y, 3, 3, 'p'); P.parts.push(spot); spend(P, C.ice.stakeM, 'ice')
  }
}
function waitOf(P) {
  let n = C.ice.wait
  const st = stationsOf(P)
  const pathCells = []
  for (let y = 0; y < H; y++) for (let x = 0; x < P.W; x++) if (PUBLIC.has(at(P, x, y))) pathCells.push([x, y])
  if (pathCells.every(([x, y]) => st.some((b) => Math.abs(b.x - x) + Math.abs(b.y - y) <= 14))) n++ // 20 steps by the ways, read as 14 cells
  if (P.blds.filter((b) => b.armoury).length >= 2) n++
  if (P.pens.filter((p) => SP[p.species].hunter).every((p) => p.fence === 'moat')) n++ // seat A: pens only; a ground has no moat
  if ([...P.pens, ...P.grounds].every((t) => t.kept)) n++
  return n
}

const PLAYERS = {
  // follower and first-timer: drag the length the hand offers, then take the advisor's next need (the largest gain)
  follower: { style: 'follower', pick: bestStars, margin: 1.0, reserve: 0, fill: 1, parts: 3, sized: false, rank: 'gain' },
  optimiser: { style: 'optimiser', pick: bestStars, margin: 1.04, reserve: 0, fill: 1, parts: 3, sized: true, rank: 'perM' },
  careful: { style: 'careful', pick: bestStars, margin: 1.08, reserve: 4, fill: 1, parts: 2, sized: true, rank: 'perM' },
  pensOnly: { style: 'pensOnly', pick: bestStars, margin: 1.06, reserve: 0, fill: 1, parts: 3, sized: true, rank: 'perM' },
  firstTimer: { style: 'firstTimer', pick: bestStars, margin: 1.0, reserve: 0, fill: 1, parts: 2, sized: false, rank: 'gain' },
}

/** One build phase. `policy` may force the round-6 choice: 'buy' or 'breed'. */
function build(P, pl, r, ask, daysLeft, rnd, policy) {
  const say = (what) => P.timeline.push({ day: P.day, round: r, what })
  const slip = pl.style === 'firstTimer'
  const pick = slip ? (all) => (rnd() < 0.35 && !P.firstDragDone ? all[Math.floor(rnd() * all.length)] : pl.pick(all)) : pl.pick
  fixAct(P, pl.style === 'careful' ? 'careful' : 'letter')
  if (pl.style === 'pensOnly') return buildPens(P, pl, r, ask, daysLeft, say)
  const want = () => projected(P, Math.max(0, daysLeft - 1)) < ask * pl.margin
  // restock what the hunt took (the advisor names a ground below its crowding point); the first-timer forgets some days
  for (const g of P.grounds) if (g.use !== 'ride' && !(slip && rnd() < 0.3)) { const n = restock(P, g, pl.fill); if (n) say(`restocks ${g.use} +${n}`) }
  // the round's new thing, as the advisor names it
  if (r === 4 && !P.grounds.some((g) => g.use === 'safari')) {
    const gap = Math.max(ask * pl.margin - projected(P, 0), 200)
    const plan = groundFor(P, 'safari', gap, pick, C.ground.maxLen, pl.sized)
    if (plan && tryAct(P, pl.style, () => actGround(P, 'safari', plan, pl.fill))) { P.firstDragDone = true; say(`drags a safari ground ${plan.w}x${plan.h} (${capOf(P.grounds.at(-1))} raptors), ${plan.stars} stars`) }
    else { say(plan ? 'saves for the safari' : 'finds no room for a safari'); if (plan) return } // the advisor names the safari until it stands
    fixAct(P, pl.style === 'careful' ? 'careful' : 'letter')
  }
  if (C.arrives[r]?.length) {
    const order = pl.style === 'careful' && C.arrives[r].includes('ride') ? ['ride', ...C.arrives[r].filter((u) => u !== 'ride')] : C.arrives[r]
    for (const use of order) {
      if (P.grounds.some((g) => g.use === use)) continue
      if (use !== order[0] && !want()) continue
      const gap = Math.max(ask * pl.margin - projected(P, daysLeft), 200)
      const plan = groundFor(P, use, gap, pick, use === 'hunt' ? 7 : 8, pl.sized)
      if (!plan) { say(`finds no room for a ${use}`); continue }
      if (tryAct(P, pl.style, () => actGround(P, use, plan, pl.fill))) say(`drags a ${use} ground ${plan.w}x${plan.h} (${capOf(P.grounds.at(-1))} heads), ${plan.stars} stars`)
      else say(`cannot pay for a ${use}`)
      fixAct(P, pl.style === 'careful' ? 'careful' : 'letter')
    }
  }
  if (r >= C.hatchery.roundFrom) {
    const g = P.grounds.filter((x) => x.use !== 'ride' && !x.hatchery).sort((a, b) => (b.use === 'hunt') - (a.use === 'hunt'))[0]
    let breed = policy ? policy === 'breed' : chooseBreed(P, pl, g, daysLeft)
    if (g && breed && actHatchery(P, g)) say(`builds a hatchery on the ${g.use} ground`)
  }
  // then, until the projection meets the aim: the best guests per dollar of a new pen, a second ground, a yard
  let guard = 0
  while (want() && guard++ < 10) {
    const c = bestExtra(P, pl, r, pick)
    if (!c || P.cash - c.cost < pl.reserve) break
    if (!tryAct(P, pl.style, c.apply)) break
    say(c.what)
    fixAct(P, pl.style === 'careful' ? 'careful' : 'letter')
  }
  if (r === 6 && !P.cut && P.pens.length + P.grounds.length >= C.ice.pens) stake(P, pl.parts) // the strip carries the Ice Age
}
/** A ground made longer: its end dragged on by `k` cells, its way through laid on with it. */
function extendPlan(P, g, k) {
  const horiz = g.w >= g.h
  const opts = horiz ? [[g.x + g.w, g.y, k, g.h], [g.x - k, g.y, k, g.h]] : [[g.x, g.y + g.h, g.w, k], [g.x, g.y - k, g.w, k]]
  if (Math.max(g.w, g.h) + k > C.ground.maxLen + 2) return null
  for (const [x0, y0, w, h] of opts) {
    if (!rectFree(P, x0, y0, w, h)) continue
    let ok = true
    for (let y = y0 - 1; y <= y0 + h && ok; y++) for (let x = x0 - 1; x <= x0 + w && ok; x++) {
      const inNew = x >= x0 && x < x0 + w && y >= y0 && y < y0 + h, inOld = x >= g.x && x < g.x + g.w && y >= g.y && y < g.y + g.h
      if (!inNew && !inOld && PENLIKE.has(at(P, x, y))) ok = false
    }
    if (ok) return { x: x0, y: y0, w, h }
  }
  return null
}
function actExtend(P, g, e, fillShare) {
  const cost = e.w * e.h * C.ground.cellM
  if (P.cash < cost) return false
  spend(P, cost, 'grounds')
  fill(P, e.x, e.y, e.w, e.h, 'g')
  if (g.w >= g.h) { for (let x = e.x; x < e.x + e.w; x++) put(P, x, g.y + 1, 't'); g.x = Math.min(g.x, e.x); g.w += e.w }
  else { for (let y = e.y; y < e.y + e.h; y++) put(P, g.x + 1, y, 't'); g.y = Math.min(g.y, e.y); g.h += e.h }
  dirty(P)
  restock(P, g, fillShare)
  return true
}
function chooseBreed(P, pl, g, daysLeft) {
  if (!g) return false
  if (pl.style === 'follower' || pl.style === 'firstTimer') return !P.blds.some((b) => b.kind === 'hatchery') // the advisor names it once
  if (pl.style === 'careful') return g.use === 'hunt' && !P.blds.some((b) => b.kind === 'hatchery')
  // the optimiser: hatchlings it would use (the hunt's take) at the egg price, the rest sold at half, against the price
  const days = daysLeft + 2
  const used = g.use === 'hunt' ? Math.min(C.hatchery.perDay, huntUse(g)) * days : 0
  const value = used * P.egg.raptor + (C.hatchery.perDay * days - used) * P.egg.raptor * C.sellShare
  return value > C.hatchery.priceM + C.hatchery.upkeepM * days
}
function bestExtra(P, pl, r, pick) {
  const cands = []
  const base = guestsOf(P, 0).all
  for (const species of PENS_BY_ROUND(r)) {
    if (species === 'tyrannosaurus' && pl.style === 'careful') continue
    const sp = SP[species], all = placesFor(P, sp.side, sp.side, sp.reach)
    if (!all.length) continue
    const s = pick(all), nth = P.pens.filter((p) => p.species === species).length + 1
    const fence = species === 'tyrannosaurus' ? 'electric' : pl.style === 'careful' && sp.hunter ? 'moat' : 'wire'
    let cost = sp.priceM + FENCE[fence].priceM + s.linkM + s.extraM + (species === 'tyrannosaurus' && weapons(P) < 3 * (tyrants(P).length + 1) ? 7 : 0)
    const gain = sp.crowd * STAR[s.stars] * NOV[Math.min(nth, 3) - 1] * FENCE[fence].view * C.decay ** (r - 3)
    cands.push({ cost, gain, what: `pen: ${species}`, apply: () => actPen(P, species, pick, fence) })
  }
  for (const use of Object.entries(C.arrives).filter(([q]) => q <= r).flatMap(([, u]) => u)) {
    if (use === 'hunt' && P.grounds.filter((g) => g.use === 'hunt').length >= 1 && pl.style === 'careful') continue
    const plan = groundPlan(P, use, 6, pick)
    if (!plan) continue
    const k = P.grounds.filter((g) => g.use === use).length
    const cap = Math.floor((plan.w * plan.h) / (use === 'ride' ? 4 : 2) * pl.fill)
    const per = use === 'ride' ? C.perHead.rideTame : C.perHead[use]
    const cost = plan.w * plan.h * C.ground.cellM + C.piece[use] + plan.linkM + plan.extraM + eggCost(P, use === 'ride' ? 'grazer' : 'raptor', cap)
    cands.push({ cost, gain: per * cap * STAR[plan.stars] * NOV[Math.min(k, 2)], what: `drags a second ${use} ground`, apply: () => actGround(P, use, plan, pl.fill) })
  }
  const kOf = {}
  for (const g of P.grounds) {
    kOf[g.use] = (kOf[g.use] ?? -1) + 1
    const e = extendPlan(P, g, 2)
    if (!e) continue
    const heads = Math.floor((e.w * e.h) / (g.use === 'ride' ? 4 : 2) * pl.fill)
    const per = g.use === 'ride' ? C.perHead.rideTame : C.perHead[g.use]
    const cost = e.w * e.h * C.ground.cellM + eggCost(P, g.use === 'ride' ? 'grazer' : 'raptor', heads)
    cands.push({ cost, gain: per * heads * STAR[starsOf(g)] * NOV[Math.min(kOf[g.use], 2)], what: `drags the ${g.use} ground 2 longer`, apply: () => actExtend(P, g, e, pl.fill) })
  }
  for (const t of [...P.pens, ...P.grounds]) if (!t.kept && t.reach) {
    const gain = (t.use ? groundGuests(P, t, 0) : penGuests(t) * C.decay ** (r - 3)) * (STAR[starsOf(t) + 1] / Math.max(STAR[starsOf(t)], 0.01) - 1)
    cands.push({ cost: C.yard.priceM, gain, what: 'yard', apply: () => actYardFor(P, t) })
  }
  if (!cands.length) return null
  const ok = cands.filter((c) => c.cost <= P.cash - pl.reserve && c.gain > 0)
  if (!ok.length) return null
  return ok.sort((a, b) => (pl.rank === 'gain' ? b.gain - a.gain : b.gain / b.cost - a.gain / a.cost))[0]
}
function buildPens(P, pl, r, ask, daysLeft, say) {
  let guard = 0
  while (projected(P, 0) < ask * pl.margin && guard++ < 12) {
    const cands = []
    for (const species of PENS_BY_ROUND(r)) {
      const sp = SP[species], all = placesFor(P, sp.side, sp.side, sp.reach)
      if (!all.length) continue
      const s = pl.pick(all), nth = P.pens.filter((p) => p.species === species).length + 1
      const fence = species === 'tyrannosaurus' ? 'electric' : 'wire'
      const cost = sp.priceM + FENCE[fence].priceM + s.linkM + s.extraM + (species === 'tyrannosaurus' ? 7 : 0)
      cands.push({ cost, gain: sp.crowd * STAR[s.stars] * NOV[Math.min(nth, 3) - 1] * C.decay ** (r - 3), apply: () => actPen(P, species, pl.pick, fence), what: `pen: ${species}` })
    }
    for (const t of P.pens) if (!t.kept) cands.push({ cost: C.yard.priceM, gain: penGuests(t) * 0.75 * C.decay ** (r - 3), apply: () => actYardFor(P, t), what: 'yard' })
    const ok = cands.filter((c) => c.cost <= P.cash).sort((a, b) => b.gain / b.cost - a.gain / a.cost)
    if (!ok.length || !tryAct(P, 'letter', ok[0].apply)) break
    say(ok[0].what)
    fixAct(P, 'letter')
  }
  if (r === 6 && !P.cut) stake(P, pl.parts)
}

// ------------------------------------------------------------------ the cut and the night's facts
function snapshotCut(P, by, N) {
  const ctl = P.blds.find((b) => b.kind === 'control') ?? { x: 10, y: 10 }
  const fromDoor = (x, y) => (Math.abs(x - ctl.x) + Math.abs(y - ctl.y)) * 24
  const packs = [], where = { pens: 0, safari: 0, hunt: 0 }
  const r = rngOf(`walk-${P.name}`)
  for (const p of P.pens) {
    if (p.out !== 'out' || !SP[p.species].hunter || SP[p.species].large) continue
    const n = p.species === 'velociraptor' ? 4 : 2 // 05 rule 12's count: a loose raptor pen 4, a loose dilophosaurus pen 2
    packs.push({ name: p.name, raptors: n, ground: 'pen', groundCells: 9, fromDoorM: fromDoor(p.x, p.y), fromWalkM: r() < 0.25 ? 24 : 96 }) // [guess] a pen's back gate is in reach one time in four (facts.json: 2 of 8)
    where.pens += n
  }
  for (const g of P.grounds) {
    if (g.use === 'ride' || !g.heads) continue
    const { fromWalkM, depthM } = C.groundWalk
    packs.push({ name: g.use, raptors: g.heads, ground: 'open', groundCells: g.w * g.h, fromDoorM: fromDoor(g.x, g.y), fromWalkM, depthM: depthM ?? Math.max(g.w, g.h) * 24 })
    where[g.use] += g.heads
  }
  const stations = P.blds.filter((b) => b.kind === 'station' || b.kind === 'lodge').map((b) => ({ fromDoorM: fromDoor(b.x, b.y), fromWalkM: b.kind === 'lodge' ? 0 : r() < 0.5 ? 24 : 72, armoury: !!b.armoury }))
  const trackM = P.grounds.reduce((s, g) => s + Math.max(g.w, g.h) * 24, 0)
  const facts = { name: P.name, walkM: Math.max(1500, Math.min(2100, P.tourM + trackM)), packs, large: [], stations }
  const night = nightOf(facts)
  P.cut = { by, N, day: P.day, round: P.round, facts, night, where, bred: P.bred, hunted: P.hunted, owned: night.owned }
}

// ------------------------------------------------------------------ a game
function playGame(file, playerKey, opts = {}) {
  const pl = PLAYERS[playerKey]
  const P = startPark(file, playerKey, opts.site ?? C.siteKey)
  P.name = `${playerKey}-${file.source.seed}`
  const rnd = rngOf(`play-${P.name}`)
  for (const r of [4, 5, 6]) {
    P.round = r
    if (r > 4) {
      P.openTo = Math.max(P.openTo, P.site.parcels[r][1])
      P.cash += C.grant[r] * P.grantShare
      P.egg.raptor *= 1 + P.rise[r]; P.egg.grazer *= 1 + P.rise[r]
    }
    P.eggAt[r] = { ...P.egg }
    const ask = C.ask[r]
    let deadline = P.day + C.days[r], phase = 'main', outcome = null
    while (!outcome) {
      build(P, pl, r, ask, deadline - P.day, rnd, opts.policy)
      runDay(P)
      const met = P.counted >= ask
      if (met && (r < 6 || P.day >= deadline)) { outcome = phase === 'main' ? 'first' : phase; if (phase === 'late') spend(P, 3, 'fees'); break }
      if (P.day < deadline) continue
      if (phase === 'main' && P.counted >= 0.9 * ask) { phase = 'late'; deadline += 1; P.openTo = Math.min(P.W - 1, P.openTo + 2) }
      else if (phase === 'main' || phase === 'late') { phase = 'bridge'; deadline = P.day + 2; P.cash += 10; P.openTo = Math.min(P.W - 1, P.openTo + 2) }
      else outcome = 'missed'
    }
    P.outcomes[r] = { outcome, day: P.day, counted: P.counted }
    P.grantShare = outcome === 'bridge' ? 0.8 : outcome === 'missed' ? 0.5 : 1
    if (r === 6 && !P.cut) snapshotCut(P, 'bell', waitOf(P))
  }
  P.worth = P.cash + P.grounds.reduce((s, g) => s + g.heads * (g.use === 'ride' ? P.egg.grazer : P.egg.raptor) * C.sellShare, 0)
  return P
}

// ------------------------------------------------------------------ the first-timer's minutes
// Seconds a first-timer spends, all [guess]: a word 0.3, the first meeting of a new kind of thing 45, a click 8, a drag 15,
// a buying card 6, a day watched 20, then 9% waiting on top [research: strangers G and I]. Lost spells, sized from the
// research's strangers [research, sized by guess]: a ground that will not go where it is tried 3 min (L's yard 4); a new
// way out of every station's reach, the park counting 0, 4 min (I); a hunt emptied unseen 2 min; the Ice Age stake 2 min (L).
const WORDS = { 1: 20, 2: 20, 3: 20, 4: 32, 5: 38, 6: 32 } // rounds 4 to 6 counted in design.md section 4; rounds 1 to 3 [guess]
const SEC = { word: 0.3, meet: 45, click: 8, drag: 15, card: 6, day: 20, wait: 1.09 }
const roundSec = (r, clicks, days) => (WORDS[r] * SEC.word + SEC.meet + clicks + days * SEC.day) * SEC.wait
function minutesOf(P, lost = true) {
  const rnd = rngOf(`minutes-${P.name}`)
  const byRound = {}
  let s = 0
  for (const r of [4, 5, 6]) {
    const clicks = P.timeline.filter((e) => e.round === r).reduce((t, e) => t + (/drags/.test(e.what) ? SEC.drag : /restocks/.test(e.what) ? SEC.card : SEC.click), 0)
    const days = P.outcomes[r].day - (r === 4 ? P.day0 : P.outcomes[r - 1].day)
    let t = roundSec(r, clicks, days)
    const spells = (r === 4 && rnd() < 0.35 ? 180 : 0) + (P.s7Lost?.[r] ? 240 : 0) + (r >= 5 && rnd() < 0.3 ? 120 : 0) + (r === 6 ? 120 : 0)
    if (lost) t += spells * SEC.wait
    byRound[r] = t / 60; s += t
  }
  return { all: s / 60, byRound }
}
// The same seconds over the parks' files: rounds 1 to 3 as 04's builder played them (the first-timer starts from the
// follower's park), and today's rounds 4 to 6 with scenes, for comparison. No lost spells: 04's 15 to 25 is counted so.
const filesMinutes = (file, rounds) => rounds.reduce((s, r) => { const g = file.game.rounds[r - 1]; return s + roundSec(r, g.clicks * SEC.click, g.days) }, 0) / 60

// ------------------------------------------------------------------ run
const files = {}
const load = (pl, seed) => (files[`${pl}-${seed}`] ??= JSON.parse(readFileSync(new URL(`parks/${pl}-${seed}.json`, RES), 'utf8')))
const fromFile = { follower: 'follower', optimiser: 'optimiser', careful: 'careful', pensOnly: 'optimiser', firstTimer: 'follower' }
const keys = Object.keys(PLAYERS)
const N = SEEDS.length

function runAll() {
  const games = {}
  for (const key of keys) games[key] = SEEDS.map((seed) => {
    const f = load(fromFile[key], seed)
    const P = playGame(f, key)
    P.day0 = f.end3.day
    P.file = f
    return P
  })
  // buy or breed: rounds 4 to 6 played twice, the hatchery forbidden and forced from the round it arrives
  const choice = {}
  for (const key of ['follower', 'optimiser', 'careful']) choice[key] = SEEDS.map((seed) => {
    const f = load(fromFile[key], seed)
    const buy = playGame(f, key, { policy: 'buy' }), breed = playGame(f, key, { policy: 'breed' })
    const score = (P) => [5, 6].filter((r) => r >= C.hatchery.roundFrom && P.outcomes[r].outcome === 'first').length * 1000 + P.worth
    return { seed, win: score(breed) > score(buy) ? 'breed' : 'buy', rise: Math.round(((1 + buy.rise[5]) * (1 + buy.rise[6]) - 1) * 100) }
  })
  return { games, choice }
}

const med = (xs) => { const s = [...xs].sort((a, b) => a - b); return s.length ? s[Math.floor((s.length - 1) / 2)] : NaN }
const rng2 = (xs) => `${Math.min(...xs)}-${Math.max(...xs)}`
const pct = (n, d) => `${Math.round((100 * n) / d)}%`
const firstAt = (games, k, r) => games[k].filter((P) => P.outcomes[r].outcome === 'first').length
const metAny = (games, k, r) => games[k].filter((P) => P.outcomes[r].outcome !== 'missed').length
const night = (games, k, f) => med(games[k].map((P) => f(P.cut.night)))
const half = (P, lost) => filesMinutes(P.file, [1, 2, 3]) + minutesOf(P, lost).all

function table({ games, choice }) {
  const rows = []
  const row = (what, target, ...cells) => rows.push([what, target, ...cells])
  const ft = games.firstTimer
  row('1 raptors out at night at the cut, median [range]', `>= ${C.floor}`, ...keys.map((k) => `${med(games[k].map((P) => P.cut.owned))} [${rng2(games[k].map((P) => P.cut.owned))}]`))
  row('1 parks at or over the floor in reach', `${N} of ${N}`, ...keys.map((k) => `${games[k].filter((P) => P.cut.night.inReach >= C.floor).length} of ${N}`))
  row('1 where they live: pens/safari/hunt (median)', 'said', ...keys.map((k) => ['pens', 'safari', 'hunt'].map((w) => med(games[k].map((P) => P.cut.where[w]))).join('/')))
  row('1 parks over the ceiling in reach', `0 (<= ${C.ceiling})`, ...keys.map((k) => `${games[k].filter((P) => P.cut.night.inReach > C.ceiling).length}`))
  for (const r of [4, 5, 6]) row(`2 round ${r} met by its first deadline (ask ${C.ask[r]})`, 'fol 60-80%', ...keys.map((k) => pct(firstAt(games, k, r), N)))
  row('2 round 4 met at all with pens alone', '0', '', '', '', `${metAny(games, 'pensOnly', 4)} of ${N}`, '')
  row(`3 breeding wins (rounds ${C.hatchery.roundFrom}-6), seeds of ${N}`, 'neither all', ...['follower', 'optimiser', 'careful'].map((k) => `${choice[k].filter((c) => c.win === 'breed').length}`), '', '')
  row('3 egg rise r5-r6 where breeding / buying wins', 'said', ...['follower', 'optimiser', 'careful'].map((k) => ['breed', 'buy'].map((w) => `${med(choice[k].filter((c) => c.win === w).map((c) => c.rise))}%`).join(' / ')), '', '')
  row('3 hatcheries built', 'some, not all', ...keys.map((k) => `${games[k].filter((P) => P.blds.some((b) => b.kind === 'hatchery')).length}`))
  row('4 first-timer minutes, rounds 4-6, lost spells', 'said', '', '', '', '', `${med(ft.map((P) => minutesOf(P).all)).toFixed(1)} [${rng2(ft.map((P) => Math.round(minutesOf(P).all)))}]`)
  row('4 first-timer minutes, whole half, no lost spells', '15-25 (04)', '', '', '', '', `${med(ft.map((P) => half(P, false))).toFixed(1)} [${rng2(ft.map((P) => Math.round(half(P, false))))}]`)
  row('4 the same with lost spells', 'said', '', '', '', '', `${med(ft.map((P) => half(P, true))).toFixed(1)} [${rng2(ft.map((P) => Math.round(half(P, true))))}]`)
  row('5 raptors in reach (proxy)', '22-34', ...keys.map((k) => `${night(games, k, (n) => n.inReach)}`))
  row('5 skilled: first nights lost of 100', '<= 5', ...keys.map((k) => night(games, k, (n) => n.skilled.lostOf100).toFixed(1)))
  row('5 first-timer: first nights lost of 100', '<= 20', ...keys.map((k) => night(games, k, (n) => n.firstTimer.lostOf100).toFixed(1)))
  row('5 men lost skilled / first-timer (mean)', '0-1 / 1-2', ...keys.map((k) => `${night(games, k, (n) => n.skilled.menMean).toFixed(1)}/${night(games, k, (n) => n.firstTimer.menMean).toFixed(1)}`))
  row('5 men lost skilled / first-timer (median)', '0-1 / 1-2', ...keys.map((k) => `${night(games, k, (n) => n.skilled.men)}/${night(games, k, (n) => n.firstTimer.men)}`))
  row('5 kills skilled / first-timer', '>= 6 / >= 3', ...keys.map((k) => `${Math.round(night(games, k, (n) => n.skilled.kills))}/${Math.round(night(games, k, (n) => n.firstTimer.kills))}`))
  row('5 rounds in the night (median)', 'rule 12', ...keys.map((k) => `${night(games, k, (n) => n.rounds)}`))
  row('5 longest quiet stretch, s', '<= 90', ...keys.map((k) => `${Math.round(night(games, k, (n) => Math.max(n.skilled.quietS, n.firstTimer.quietS)))}`))
  row('5 proxy targets met (median)', 'all judged', ...keys.map((k) => `${night(games, k, (n) => n.met)}/${night(games, k, (n) => n.judged)}`))
  row('  cut by part / bell; days into round 6', 'unpredictable', ...keys.map((k) => `${games[k].filter((P) => P.cut.by === 'part').length}/${games[k].filter((P) => P.cut.by === 'bell').length}; ${med(games[k].map((P) => P.cut.day - P.outcomes[5].day + 1))}`))
  row('  raptor egg as r5, r6 open / at the cut, $M', '', ...keys.map((k) => [...[5, 6].map((r) => med(games[k].map((P) => P.eggAt[r].raptor))), med(games[k].map((P) => P.egg.raptor))].map((x) => x.toFixed(1)).join('/')))
  row('  plant-eater egg as r6 opens, $M', '', ...keys.map((k) => med(games[k].map((P) => P.eggAt[6].grazer)).toFixed(1)))
  row('  eggs bought over rounds 4-6, $M', '', ...keys.map((k) => Math.round(med(games[k].map((P) => P.spent.eggs ?? 0)))))
  row('  hunted / hatched by the cut (median)', '', ...keys.map((k) => `${med(games[k].map((P) => P.cut.hunted))}/${med(games[k].map((P) => P.cut.bred))}`))
  const head = ['thing to show', 'target', 'follower', 'optimiser', 'careful', 'pens only', 'first-timer']
  const w = head.map((h, i) => Math.max(h.length, ...rows.map((r) => String(r[i]).length)))
  const line = (r) => r.map((c, i) => String(c).padEnd(w[i])).join('  ').trimEnd()
  console.log(`seat A, ${VARIANT}, site ${C.site[C.siteKey].W} by 20, seeds ${s0}-${s1 ?? s0}`)
  console.log(line(head)); for (const r of rows) console.log(line(r))
  // proxy targets missed, by name, over every scripted park
  const missed = {}
  for (const k of ['follower', 'optimiser', 'careful', 'firstTimer']) for (const P of games[k]) for (const t of P.cut.night.targets ?? []) if (t.met === false) missed[t.name ?? t.what] = (missed[t.name ?? t.what] ?? 0) + 1
  console.log(`\nproxy targets missed, parks of ${4 * N}: ${Object.entries(missed).map(([k, v]) => `${k} ${v}`).join('; ') || 'none'}`)
}

// ------------------------------------------------------------------ main
const BASE = structuredClone(C)
const resetC = () => { for (const k of Object.keys(C)) delete C[k]; Object.assign(C, structuredClone(BASE)) }
const run = runAll()
table(run)
const { games } = run

// land: does round 4's safari fit, by site
const fit = (siteKey) => SEEDS.map((seed) => { const P = startPark(load('follower', seed), 'follower', siteKey); P.openTo = C.site[siteKey].parcels[4][1]; return !!groundPlan(P, 'safari', 6, bestStars) && !!groundPlan(P, 'safari', 8, bestStars) }).filter(Boolean).length
console.log(`land: a safari of 6 and of 8 placeable as round 4 opens (follower parks): today's parcels ${fit('today')} of ${N}, the same site re-cut ${fit('resliced')} of ${N}, grown to ${C.site.grown.W} columns ${fit('grown')} of ${N}`)
const fol = games.follower.map((P) => P.file)
console.log(`length by the same seconds, follower files, no lost spells: rounds 1-3 ${med(fol.map((f) => filesMinutes(f, [1, 2, 3]))).toFixed(1)} min; today's rounds 4-6 with scenes ${med(fol.map((f) => filesMinutes(f, [4, 5, 6]))).toFixed(1)} min (stranger I lost about 25 more on scenes in round 5 [research])`)

// a first-timer's rounds 4 to 6
const T = Object.values(games).flat().find((P) => P.name === TRACE) ?? games.firstTimer[2]
const m = minutesOf(T)
console.log(`\ntimeline: ${T.name}, rounds 4-6 in ${m.all.toFixed(1)} minutes (${[4, 5, 6].map((r) => m.byRound[r].toFixed(1)).join('/')}), whole half ${half(T, true).toFixed(1)}`)
let lastDay = -1
for (const e of T.timeline) { if (e.day !== lastDay) { process.stdout.write(`\n  r${e.round} day ${e.day}: `); lastDay = e.day } else process.stdout.write('; '); process.stdout.write(e.what) }
console.log(`\n  outcomes ${[4, 5, 6].map((r) => `r${r} ${T.outcomes[r].outcome} (${T.outcomes[r].counted})`).join(', ')}; the cut by ${T.cut.by} on day ${T.cut.day}: ${T.cut.owned} raptors out (${Object.entries(T.cut.where).filter(([, v]) => v).map(([k, v]) => `${k} ${v}`).join(', ')}), ${T.cut.night.inReach} in reach, ${T.cut.night.rounds} rounds`)

// --ablate: take one of seat A's choices away at a time and read the same things in one line each
if (process.argv.includes('--ablate')) {
  const AB = [
    ['seat A as written', () => {}],
    ["06's order: ride and hunt in round 5, hatchery in round 6", () => { C.arrives = { 4: ['safari'], 5: ['hunt', 'ride'], 6: [] }; C.hatchery.roundFrom = 6 }],
    ["today's asks 1100/1330/1500", () => { C.ask = { 4: 1100, 5: 1330, 6: 1500 } }],
    ['no extra $15M in round 4', () => { C.grant[4] = 0 }],
    ['round 5 two days', () => { C.days[5] = 2 }],
    ['eggs $2.5M, own bid 1%', () => { Object.assign(C.egg, { raptor: 2.5, grazer: 5, ownBid: 0.01 }) }],
    ['hatchery $20M', () => { C.hatchery.priceM = 20 }],
    ["today's parcels, 30 columns", () => { C.siteKey = 'today' }],
    ['the same 30 columns re-cut', () => { C.siteKey = 'resliced' }],
    ['rule 12 unamended: pack spread over the ground', () => { C.groundWalk.depthM = null }],
  ]
  console.log(`\nablation: one change from seat A at a time; floor = parks at or over ${C.floor} in reach, fol/opt/car/first-timer`)
  console.log('change'.padEnd(58), 'floor        follower r4/5/6  optimiser    careful      breed wins  ft lost  in reach')
  for (const [name, change] of AB) {
    resetC(); change()
    const { games: g, choice: c } = runAll()
    const fl = ['follower', 'optimiser', 'careful', 'firstTimer'].map((k) => g[k].filter((P) => P.cut.night.inReach >= C.floor).length).join('/')
    const fr = (k) => [4, 5, 6].map((r) => Math.round((100 * firstAt(g, k, r)) / N)).join('/')
    const bw = ['follower', 'optimiser', 'careful'].map((k) => c[k].filter((x) => x.win === 'breed').length).join('/')
    console.log(name.padEnd(58), fl.padEnd(12), fr('follower').padEnd(16), fr('optimiser').padEnd(12), fr('careful').padEnd(12), bw.padEnd(11), night(g, 'firstTimer', (n) => n.firstTimer.lostOf100).toFixed(1).padEnd(8), night(g, 'follower', (n) => n.inReach))
  }
  resetC()
}

if (process.argv.includes('--debug')) for (const k of keys) for (const P of games[k].slice(0, +arg('n', 6))) console.log(`${P.name}: ${[4, 5, 6].map((r) => `${P.outcomes[r].outcome[0]}${P.outcomes[r].counted}`).join(' ')} cash ${P.cash.toFixed(0)} grounds ${P.grounds.map((g) => `${g.use}${g.w}x${g.h}:${g.heads}/${capOf(g)}*${starsOf(g)}`).join(',')} pens ${P.pens.length} blds ${P.blds.filter((b) => b.kind === 'station').length}st spent ${Object.entries(P.spent).map(([a, b]) => `${a}:${Math.round(b)}`).join(' ')}`)
if (process.argv.includes('--map')) { const P = Object.values(games).flat().find((x) => x.name === TRACE); console.log(P.g.join('').match(new RegExp(`.{${P.W}}`, 'g')).map((r, i) => `${String(i).padStart(2)} ${r}`).join('\n')); console.log(breaches(P), uncovered(P)) }
if (process.argv.includes('--low')) for (const k of keys) for (const P of games[k]) if (P.cut.owned < C.floor) console.log(`${P.name}: ${P.cut.owned} out, ${P.timeline.filter((e) => /no room|cannot|saves/.test(e.what)).map((e) => `r${e.round}d${e.day} ${e.what}`).slice(0, 4).join('; ')}`)
