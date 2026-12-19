// sim.mjs, seat E of design round 4 (2026-12-19): the ground, and nothing else new.
// Run from this folder: node sim.mjs. Stand-alone: Node's fs, the research's rounds.json and parks, and the
// research's night proxy. Nothing from src/. Every rule value in E below is a guess unless its comment names a source.
import { readFileSync } from 'node:fs'
import { nightOf } from '../../research/night/proxy.mjs'

const here = (p) => new URL(p, import.meta.url)
const RD = JSON.parse(readFileSync(here('../../research/data/rounds.json'), 'utf8'))
const parkFile = (name) => JSON.parse(readFileSync(here(`../../research/parks/${name}.json`), 'utf8'))
const SP = RD.species.rows
const W = 30, H = 20
const SHARE = RD.stars.starShare.value, NOVELTY = RD.stars.novelty.value

// ---------------------------------------------------------------- seat E's rules (design.md section 3)
export const E = {
  maxX: { 4: 23, 5: 25, 6: 29 },                       // parcels re-cut so round 4 opens 4 columns (guess)
  ask: { 4: 1800, 5: 2300, 6: 2550 },                  // guess, tuned by this file (design.md section 9)
  days: { 4: 3, 5: 2, 6: 3 },                          // research: ROUNDS.days
  grant: { 4: 60, 5: 45, 6: 45 },                      // 5, 6 research (ROUNDS.grantM); 4 raised from 40 (guess)
  ground: { short: [3, 5], long: [3, 12], cellM: 0.25, cellsPerHead: 2, most: 2 }, // a second only when the first is boxed in
  raptor: { guests: 50, eggM: 2.5, riseBoughtM: 0.1, riseDayM: 0.25 }, // a raptor pen's 240 / 6 heads is 40 (research); 50 a guess
  breedEvery: 5,                                       // a ground with room gains 1 a day for every 5 it holds, at least 1
  keepCells: 7,                                        // a yard door within 7 cells of the gate: kept (reads 10 lane steps)
  linkMost: 14,                                        // the hand lays at most 14 cells of path to a gate or front (guess)
  licence: 30,                                         // raptors a park may keep, pens and grounds (guess; need.md wants 22 to 34 in reach)
}
// tuning only: E_ASK=a,b,c E_CELL=m E_GRANT4=g E_BREED=n E_GUESTS=g E_EGG=p,b,d E_CAP=n E_MOST=n override the values above for one run
if (process.env.E_ASK) { const [a, b, c] = process.env.E_ASK.split(',').map(Number); E.ask = { 4: a, 5: b, 6: c } }
if (process.env.E_CELL) E.ground.cellM = Number(process.env.E_CELL)
if (process.env.E_GRANT4) E.grant[4] = Number(process.env.E_GRANT4)
if (process.env.E_CAP) E.licence = Number(process.env.E_CAP)
if (process.env.E_MOST) E.ground.most = Number(process.env.E_MOST)
if (process.env.E_BREED) E.breedEvery = Number(process.env.E_BREED)
if (process.env.E_GUESTS) E.raptor.guests = Number(process.env.E_GUESTS)
if (process.env.E_EGG) { const [p, b, d] = process.env.E_EGG.split(',').map(Number); Object.assign(E.raptor, { eggM: p, riseBoughtM: b, riseDayM: d }) }
const ACT = { control: 4, shelter: 6, station: 8, upkeep: 0.4, radius: 10, armoury: 8, weapon: 1 } // research
const DAY = { ticket: RD.day.ticketM, billM: 2.5 }     // bill: $1M + 0.15M x ~10 steps (research formula, steps a guess)
const NIGHT = { cellM: 24, earshotM: 48, detour: 1.0, walk: [1500, 2100], jobs: [5, 7] } // straight lines, as the proxy's facts are

// ---------------------------------------------------------------- a small seeded die (first-timer only)
const rng = (seed) => { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32) }

// ---------------------------------------------------------------- the park, from the research's end of round 3
const D4 = [[1, 0], [-1, 0], [0, 1], [0, -1]]
const inside = (x, y) => x >= 0 && x < W && y >= 0 && y < H
const isFree = (c) => c === '.' || c === 'f'
const isPathC = (c) => c === '=' || c === '+'
const PEN_C = 'GSTDFRXK'
const WORKS_C = 'ysacl-'
const LETTER = { gallimimus: 'G', stegosaurus: 'S', triceratops: 'T', diplodocus: 'D', dilophosaurus: 'F', velociraptor: 'R', tyrannosaurus: 'X' }
const xy = (id) => ({ x: id % W, y: Math.floor(id / W) })

function stateOf(p, pol) {
  const e = p.end3
  const st = {
    name: p.name, seed: p.source.seed, pol,
    grid: e.map.map((r) => r.split('')),
    cash0: e.cashBeforeGrantM + E.grant[4] * (e.grantPaidM / RD.rounds[3].grantM),
    pens: e.pens.map((q) => ({ species: q.species, x: q.x, y: q.y, side: q.side, front: xy(q.front), back: xy(q.back), fence: q.fence, stars: q.stars, kept: q.kept, nth: q.nth, out: q.outAtNight })),
    buildings: e.buildings.map((b) => ({ kind: b.kind, x: b.x, y: b.y, armoury: b.armoury })),
    grounds: [], cash: 0, day: e.day, deadline: e.deadline, openTo: Math.max(e.land.openTo, E.maxX[4]),
    round: 4, eggs: 0, licenceDay: e.day, record: [], log: [], clicks: { 4: 0, 5: 0, 6: 0 }, misses: 0, slips: 0,
    act: false, cut: null, spentEggsM: 0, guests3: e.guests,
  }
  return st
}

// ---------------------------------------------------------------- guests, the one number
const penGuests = (st, q) => SP[q.species].crowd * SHARE[q.stars] * NOVELTY[Math.min(q.nth, 3) - 1] * RD.fences.rows[q.fence].view
const groundGuests = (g) => Math.min(g.heads, g.room) * E.raptor.guests * SHARE[g.stars]
const guestsOf = (st) => Math.round(st.pens.reduce((s, q) => s + penGuests(st, q), 0) + st.grounds.reduce((s, g) => s + groundGuests(g), 0))
const counted = (st) => (actMet(st) ? guestsOf(st) : 0)
const eggPrice = (st) => E.raptor.eggM + E.raptor.riseBoughtM * st.eggs + E.raptor.riseDayM * Math.max(0, st.day - st.licenceDay)
const growth = (h, room) => (h >= 2 && h < room ? Math.min(room - h, Math.max(1, Math.floor(h / E.breedEvery))) : 0)
const onGround = (st) => st.grounds.reduce((s, g) => s + g.heads, 0)
const raptorsKept = (st) => onGround(st) + st.pens.filter((q) => q.species === 'velociraptor').length * SP.velociraptor.heads
const licenceLeft = (st) => Math.max(0, E.licence - raptorsKept(st))

// ---------------------------------------------------------------- the map
const B = (st, kind) => st.buildings.filter((b) => b.kind === kind)
const centre = (b) => ({ x: b.x + 1, y: b.y + 1 })
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
const manh = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y)
function publicCells(st) {
  const out = []
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (isPathC(st.grid[y][x]) || st.grid[y][x] === 'k') out.push({ x: x + 0.5, y: y + 0.5 })
  return out
}
const covered = (st, c, r = ACT.radius) => B(st, 'station').some((s) => dist(c, centre(s)) <= r)
function actMet(st) {
  if (st.round < 4) return true
  if (!B(st, 'control').length || !B(st, 'shelter').length) return false
  return publicCells(st).every((c) => covered(st, c))
}
// The hand lays a path from a cell outside a thing to the nearest guest path (04 rule 2).
function linkOf(st, sx, sy) {
  if (!inside(sx, sy) || sx > st.openTo) return null
  const c0 = st.grid[sy][sx]
  if (isPathC(c0)) return []
  const walkable = (c) => isFree(c) || c === '-' || c === '~'
  if (!walkable(c0)) return null
  const prev = new Map([[sy * W + sx, -1]]), q = [[sx, sy, 0]]
  while (q.length) {
    const [x, y, n] = q.shift()
    if (n >= E.linkMost) continue
    for (const [dx, dy] of D4) {
      const nx = x + dx, ny = y + dy
      if (!inside(nx, ny) || nx > st.openTo) continue
      const id = ny * W + nx
      if (prev.has(id)) continue
      const c = st.grid[ny][nx]
      if (isPathC(c)) { const cells = []; for (let cur = y * W + x; cur !== -1; cur = prev.get(cur)) cells.push(cur); return cells }
      if (walkable(c)) { prev.set(id, y * W + x); q.push([nx, ny, n + 1]) }
    }
  }
  return null
}
const linkCost = (st, cells) => cells.reduce((s, id) => { const c = st.grid[Math.floor(id / W)][id % W]; return s + (c === '-' || c === '~' ? 1 : c === 'f' ? 0.4 : 0.2) }, 0)
const lay = (st, cells) => { for (const id of cells) { const { x, y } = xy(id); st.grid[y][x] = st.grid[y][x] === '-' ? '+' : '=' } }
function rectFits(st, x0, y0, w, h, cellOk = isFree, ring = true) {
  if (x0 < 0 || y0 < 0 || x0 + w > W || y0 + h > H || x0 + w - 1 > st.openTo) return false
  for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) if (!cellOk(st.grid[y][x])) return false
  if (!ring) return true
  for (let y = y0 - 1; y <= y0 + h; y++) for (let x = x0 - 1; x <= x0 + w; x++) {
    if (!inside(x, y) || (y >= y0 && y < y0 + h && x >= x0 && x < x0 + w)) continue
    if (PEN_C.includes(st.grid[y][x]) || st.grid[y][x] === 'k') return false
  }
  return true
}
const worksNear = (st, c, r = 2) => { for (let y = c.y - r; y <= c.y + r; y++) for (let x = c.x - r; x <= c.x + r; x++) if (inside(x, y) && WORKS_C.includes(st.grid[y][x])) return true; return false }
const fed = (st, c, cells) => [...B(st, 'yard'), ...B(st, 'lab')].some((b) => manh(centre(b), c) <= cells)

// ---------------------------------------------------------------- buildings (2 by 2 on open ground)
function spots(st, moving = false) {
  const out = [], ok = moving ? (c) => c === '.' || c === 'f' || c === '-' || c === '=' || c === '+' : (c) => c === '.'
  for (let y = 0; y < H - 1; y++) for (let x = 0; x < W - 1; x++) if (rectFits(st, x, y, 2, 2, ok, false)) out.push({ x, y })
  return out
}
function build(st, kind, at, price) {
  for (let y = at.y; y < at.y + 2; y++) for (let x = at.x; x < at.x + 2; x++) st.grid[y][x] = { yard: 'y', station: 's', control: 'c', shelter: 'h' }[kind]
  st.buildings.push({ kind, x: at.x, y: at.y, armoury: false }); st.cash -= price; click(st)
}
function coverStations(st, radius, avoid = []) {
  for (let guard = 0; guard < 8; guard++) {
    const todo = publicCells(st).filter((c) => !covered(st, c, radius))
    if (!todo.length) return true
    let best = null, bestN = 0
    // a spot on open ground; failing that, one where a path or lane is moved aside for $1M (04 rule 9: anything moves)
    const open = spots(st)
    for (const s of [...open, ...(open.some((s) => todo.some((t) => dist(t, { x: s.x + 1, y: s.y + 1 }) <= radius)) ? [] : spots(st, true).map((x) => ({ ...x, moved: true })))]) {
      const c = { x: s.x + 1, y: s.y + 1 }
      if (avoid.some((a) => Math.abs(a.x - c.x + 0.5) <= 3 && Math.abs(a.y - c.y + 0.5) <= 3)) continue
      const n = todo.filter((t) => dist(t, c) <= radius).length
      if (n > bestN) { best = s; bestN = n }
    }
    if (!best || st.cash < ACT.station + (best.moved ? 1 : 0)) return false
    build(st, 'station', best, ACT.station + (best.moved ? 1 : 0))
    if (best.moved) st.moves = (st.moves ?? 0) + 1
  }
  return publicCells(st).every((c) => covered(st, c, radius))
}
function placeAct(st) {
  const pol = st.pol
  const vc = centre(B(st, 'visitorCenter')[0])
  const pens = st.pens.map((q) => ({ x: q.x + q.side / 2, y: q.y + q.side / 2 }))
  const mid = { x: pens.reduce((s, c) => s + c.x, 0) / pens.length, y: pens.reduce((s, c) => s + c.y, 0) / pens.length }
  const best = [...st.pens].sort((a, b) => penGuests(st, b) - penGuests(st, a))[0]
  const aim = pol.style === 'optimiser' ? { x: best.front.x, y: best.front.y } : pol.style === 'careful' ? mid : vc
  const near = (a) => (s) => dist({ x: s.x + 1, y: s.y + 1 }, a)
  coverStations(st, pol.stationRadius)
  if (!B(st, 'control').length) { const c = [...spots(st)].sort((a, b) => near(aim)(a) - near(aim)(b))[0]; if (c) build(st, 'control', c, ACT.control) }
  const ctl = B(st, 'control')[0]
  if (ctl && !B(st, 'shelter').length) {
    const far = spots(st).filter((s) => dist({ x: s.x + 1, y: s.y + 1 }, centre(ctl)) >= 10)
    far.sort((a, b) => near(centre(ctl))(b) - near(centre(ctl))(a))
    const pick = pol.style === 'careful' ? far[far.length - 1] : far[0]
    if (pick) build(st, 'shelter', pick, ACT.shelter)
  }
  coverStations(st, pol.stationRadius)
  st.act = true
}

// ---------------------------------------------------------------- pens (as built), and the tyrannosaur
function penOption(st, species, fence) {
  const s = SP[species], n = s.side, nth = st.pens.filter((q) => q.species === species).length + 1
  let best = null
  for (let y0 = 0; y0 + n <= H; y0++) for (let x0 = 0; x0 + n <= W; x0++) {
    if (!rectFits(st, x0, y0, n, n)) continue
    const m = Math.floor(n / 2)
    const sides = [{ f: { x: x0 + m, y: y0 - 1 }, b: { x: x0 + m, y: y0 + n } }, { f: { x: x0 + m, y: y0 + n }, b: { x: x0 + m, y: y0 - 1 } },
      { f: { x: x0 - 1, y: y0 + m }, b: { x: x0 + n, y: y0 + m } }, { f: { x: x0 + n, y: y0 + m }, b: { x: x0 - 1, y: y0 + m } }]
    for (const t of sides) {
      const link = linkOf(st, t.f.x, t.f.y)
      if (!link) continue
      const ends = link.length ? [xy(link[0]), xy(link[link.length - 1])] : []
      if (ends.some((c) => !covered(st, { x: c.x + 0.5, y: c.y + 0.5 }, st.pol.stationRadius)) && !coverable(st, ends, { x0, y0, w: n, h: n })) continue
      const kept = fed(st, t.b, Math.floor(s.reach / 1.4)), unspoilt = !worksNear(st, t.f)
      const stars = 1 + (kept ? 1 : 0) + (kept && unspoilt ? 1 : 0)
      const cost = s.priceM + RD.fences.rows[fence].priceM + linkCost(st, link)
      const guests = s.crowd * SHARE[stars] * NOVELTY[Math.min(nth, 3) - 1] * RD.fences.rows[fence].view
      if (!best || guests / cost > best.guests / best.cost) best = { kind: 'pen', species, fence, x0, y0, n, t, link, stars, kept, nth, cost, guests }
    }
  }
  return best
}
function doPen(st, o) {
  for (let y = o.y0; y < o.y0 + o.n; y++) for (let x = o.x0; x < o.x0 + o.n; x++) st.grid[y][x] = LETTER[o.species]
  lay(st, o.link); st.cash -= o.cost; click(st)
  const hunter = SP[o.species].hunter
  const out = o.fence === 'moat' ? 'held' : o.species === 'velociraptor' || (!o.kept && hunter) || (SP[o.species].nightStrength > RD.fences.nightHolds[o.fence]) ? 'out' : 'tie'
  st.pens.push({ species: o.species, x: o.x0, y: o.y0, side: o.n, front: o.t.f, back: o.t.b, fence: o.fence, stars: o.stars, kept: o.kept, nth: o.nth, out })
  coverStations(st, st.pol.stationRadius, st.grounds.map((x) => x.halt))
}
function trexOption(st) {
  if (st.round < 5 || st.pens.some((q) => q.species === 'tyrannosaurus')) return null
  const fence = st.pol.style === 'careful' ? 'moat' : 'electric'
  const o = penOption(st, 'tyrannosaurus', fence)
  if (!o) return null
  const armouries = st.buildings.filter((b) => b.armoury).length
  o.cost += armouries ? ACT.weapon * 3 : ACT.armoury + ACT.weapon * 3
  o.kind = 'trex'
  return o
}
function doTrex(st, o) {
  doPen(st, o)
  if (!st.buildings.some((b) => b.armoury)) { const s = B(st, 'station')[0]; if (s) s.armoury = true }
}

// ---------------------------------------------------------------- the ground: seat E's one new thing
// Two to a park at most, the second only when the first is boxed in. A rectangle 3 to 5 cells across, 3 to 12 long. Its gate is at one short end, its drive runs down the middle to
// the halt at the far end. Its fence, gate, drive and the path from the gate lay themselves.
function groundOption(st, room) {
  const g = E.ground, want = room * g.cellsPerHead
  let best = null
  for (let s = g.short[0]; s <= g.short[1]; s++) for (let l = Math.max(g.long[0], s); l <= g.long[1]; l++) {
    for (const horiz of [true, false]) {
      const w = horiz ? l : s, h = horiz ? s : l
      for (let y0 = 0; y0 + h <= H; y0++) for (let x0 = 0; x0 + w <= W; x0++) {
        if (!rectFits(st, x0, y0, w, h)) continue
        const m = Math.floor(s / 2)
        const ends = horiz
          ? [{ gate: { x: x0 - 1, y: y0 + m }, first: { x: x0, y: y0 + m }, halt: { x: x0 + w - 1, y: y0 + m } }, { gate: { x: x0 + w, y: y0 + m }, first: { x: x0 + w - 1, y: y0 + m }, halt: { x: x0, y: y0 + m } }]
          : [{ gate: { x: x0 + m, y: y0 - 1 }, first: { x: x0 + m, y: y0 }, halt: { x: x0 + m, y: y0 + h - 1 } }, { gate: { x: x0 + m, y: y0 + h }, first: { x: x0 + m, y: y0 + h - 1 }, halt: { x: x0 + m, y: y0 } }]
        for (const e of ends) {
          const link = linkOf(st, e.gate.x, e.gate.y)
          if (!link) continue
          const cells = w * h, kept = fed(st, e.gate, E.keepCells)
          const stationNeed = [e.first, e.halt].some((c) => !covered(st, { x: c.x + 0.5, y: c.y + 0.5 }))
          if (stationNeed && !coverable(st, [e.first, e.halt], { x0, y0, w, h })) continue
          const cost = cells * g.cellM + linkCost(st, link) + (kept ? 0 : 6) + (stationNeed ? ACT.station : 0)
          const waste = Math.max(0, cells - want) * 0.15 + Math.max(0, want - cells) * 1.2
          const careful = st.pol.style === 'careful' ? B(st, 'station').reduce((m, b) => Math.min(m, dist(centre(b), e.halt)), 99) * 0.2 : 0
          // the hand favours a place the ground can later be stretched from (free ground past the halt)
          const more = stretchOption(st, { x0, y0, w, h, horiz, halt: e.halt, first: e.first })
          const score = cost + waste + careful - (more ? more.cells : 0) * 0.4
          if (!best || score < best.score) best = { kind: 'ground', x0, y0, w, h, horiz, ...e, link, cells, room: Math.floor(cells / g.cellsPerHead), kept, stationNeed, cost, score }
        }
      }
    }
  }
  return best
}
function doGround(st, o) {
  for (let y = o.y0; y < o.y0 + o.h; y++) for (let x = o.x0; x < o.x0 + o.w; x++) st.grid[y][x] = 'K'
  const dx = Math.sign(o.halt.x - o.first.x), dy = Math.sign(o.halt.y - o.first.y)
  for (let c = { ...o.first }; ; c = { x: c.x + dx, y: c.y + dy }) { st.grid[c.y][c.x] = 'k'; if (c.x === o.halt.x && c.y === o.halt.y) break }
  lay(st, o.link)
  st.cash -= o.cells * E.ground.cellM + linkCost(st, o.link); click(st)
  const g = { x0: o.x0, y0: o.y0, w: o.w, h: o.h, horiz: o.horiz, gate: o.gate, first: o.first, halt: o.halt, room: o.room, heads: 0, kept: o.kept, stars: 1, bornDay: st.day }
  st.grounds.push(g)
  if (!g.kept) { const s = yardSpot(st, g); if (s && st.cash >= 6) { build(st, 'yard', s, 6); g.kept = true } }
  coverStations(st, st.pol.stationRadius, st.grounds.map((x) => x.halt))
  starsOf(st)
  return g
}
// a station could still stand within s.7's reach of these cells, off the given rectangle and clear of halts
const coverable = (st, cells, rect) => spots(st).some((p) => {
  if (p.x + 1 >= rect.x0 && p.x <= rect.x0 + rect.w - 1 && p.y + 1 >= rect.y0 && p.y <= rect.y0 + rect.h - 1) return false
  return cells.every((c) => dist({ x: c.x + 0.5, y: c.y + 0.5 }, { x: p.x + 1, y: p.y + 1 }) <= st.pol.stationRadius)
})
const yardSpot = (st, g) => spots(st).filter((p) => manh({ x: p.x + 1, y: p.y + 1 }, g.gate) <= E.keepCells && dist({ x: p.x + 1, y: p.y + 1 }, g.halt) > 3)
  .sort((a, b) => manh({ x: a.x + 1, y: a.y + 1 }, g.gate) - manh({ x: b.x + 1, y: b.y + 1 }, g.gate))[0]
// Stretching: the same drag, from the far fence. The ground grows past its halt, which moves to the new end.
function stretchOption(st, g) {
  const short = g.horiz ? g.h : g.w, long = g.horiz ? g.w : g.h
  const dir = g.horiz ? Math.sign(g.halt.x - g.first.x) || 1 : Math.sign(g.halt.y - g.first.y) || 1
  let k = 0
  for (; long + k < E.ground.long[1]; k++) {
    const strip = []
    for (let i = 0; i < short; i++) strip.push(g.horiz ? { x: g.halt.x + dir * (k + 1), y: g.y0 + i } : { x: g.x0 + i, y: g.halt.y + dir * (k + 1) })
    const ok = strip.every((c) => inside(c.x, c.y) && c.x <= st.openTo && isFree(st.grid[c.y][c.x])) &&
      strip.every((c) => D4.every(([dx, dy]) => { const n = { x: c.x + dx, y: c.y + dy }; if (!inside(n.x, n.y)) return true; const ch = st.grid[n.y][n.x]; const own = n.x >= g.x0 && n.x < g.x0 + g.w && n.y >= g.y0 && n.y < g.y0 + g.h; return own || strip.some((s) => s.x === n.x && s.y === n.y) || !(PEN_C.includes(ch) || ch === 'k') }))
    if (!ok) break
  }
  if (!k) return null
  return { kind: 'stretch', g, k, dir, cells: k * short, room: Math.floor(k * short / E.ground.cellsPerHead), cost: k * short * E.ground.cellM }
}
function doStretch(st, o) {
  const g = o.g, short = g.horiz ? g.h : g.w
  for (let j = 1; j <= o.k; j++) for (let i = 0; i < short; i++) { const c = g.horiz ? { x: g.halt.x + o.dir * j, y: g.y0 + i } : { x: g.x0 + i, y: g.halt.y + o.dir * j }; st.grid[c.y][c.x] = 'K' }
  const old = { ...g.halt }
  g.halt = g.horiz ? { x: g.halt.x + o.dir * o.k, y: g.halt.y } : { x: g.halt.x, y: g.halt.y + o.dir * o.k }
  for (let c = { ...old }; ; c = g.horiz ? { x: c.x + o.dir, y: c.y } : { x: c.x, y: c.y + o.dir }) { st.grid[c.y][c.x] = 'k'; if (c.x === g.halt.x && c.y === g.halt.y) break }
  if (g.horiz) { if (o.dir < 0) g.x0 -= o.k; g.w += o.k } else { if (o.dir < 0) g.y0 -= o.k; g.h += o.k }
  g.room = Math.floor(g.w * g.h / E.ground.cellsPerHead)
  st.cash -= o.cost; click(st)
  coverStations(st, st.pol.stationRadius, st.grounds.map((x) => x.halt))
  starsOf(st)
}
function starsOf(st) {
  for (const g of st.grounds) { const unspoilt = !worksNear(st, g.halt); g.stars = 1 + (g.kept ? 1 : 0) + (g.kept && unspoilt ? 1 : 0) }
}
function buy(st, g, n) {
  let k = 0
  for (; k < n && g.heads < g.room && licenceLeft(st) > 0; k++) {
    const p = eggPrice(st)
    if (st.cash - p < st.pol.reserveM) break
    st.cash -= p; st.spentEggsM += p; st.eggs++; g.heads++
  }
  if (k) click(st)
  return k
}

// ---------------------------------------------------------------- one day
function click(st) { st.clicks[st.round] = (st.clicks[st.round] ?? 0) + 1; if (st.pol.slip && st.rand() < st.pol.slip) { st.slips++; st.cash -= 1 } }
function runDay(st) {
  st.day++
  const upkeep = B(st, 'yard').length * 0.4 + B(st, 'station').length * 0.4 + st.buildings.filter((b) => b.armoury).length * 0.4
  const bills = st.pens.reduce((s, q) => s + SP[q.species].menace * RD.fences.rows[q.fence].risk * (q.kept ? 1 : 2), 0) * DAY.billM
    + st.grounds.length * SP.velociraptor.menace * DAY.billM
  st.cash += guestsOf(st) * DAY.ticket - upkeep - bills
  for (const g of st.grounds) g.heads += Math.min(licenceLeft(st), growth(g.heads, g.room))
}

// ---------------------------------------------------------------- the players
// style: who decides. stock: 'buy' fills to today's ask; 'breed' buys only what breeding will not bring by the deadline.
export const PLAYERS = {
  follower: { style: 'follower', stock: 'buy', stationRadius: 10, reserveM: 0, margin: 0, stakePerDay: 3, grounds: true },
  optimiser: { style: 'optimiser', stock: 'breed', stationRadius: 10, reserveM: 0, margin: 0.03, stakePerDay: 7, grounds: true },
  careful: { style: 'careful', stock: 'buy', stationRadius: 6, reserveM: 4, margin: 0.08, stakePerDay: 2, grounds: true, armouries: 2 },
  pensOnly: { style: 'follower', stock: 'buy', stationRadius: 10, reserveM: 0, margin: 0, stakePerDay: 3, grounds: false },
  firstTimer: { style: 'follower', stock: 'buy', stationRadius: 10, reserveM: 0, margin: 0, stakePerDay: 3, grounds: true, slip: 0.1 },
}
function projected(st) {
  if (st.pol.stock !== 'breed') return guestsOf(st)
  const left = Math.max(0, st.deadline - st.day)
  const save = st.grounds.map((g) => g.heads)
  for (let d = 0; d < left; d++) for (const g of st.grounds) g.heads += growth(g.heads, g.room)
  const v = guestsOf(st)
  st.grounds.forEach((g, i) => { g.heads = save[i] })
  return v
}
const perHead = (g) => E.raptor.guests * SHARE[g.stars]
function headsNeeded(st, short, stars = 3) { return Math.ceil(short / (E.raptor.guests * SHARE[stars])) }
function buildDay(st) {
  const pol = st.pol, r = st.round
  if (r >= 4 && !st.act) placeAct(st)
  if (!actMet(st)) coverStations(st, pol.stationRadius, st.grounds.map((x) => x.halt))
  const target = Math.round(E.ask[r] * (1 + pol.margin))
  for (let guard = 0; guard < 25; guard++) {
    const short = target - projected(st)
    if (short <= 0) break
    const opts = []
    // the round's arrival first for the follower (the advisor names it); everyone weighs it
    const tx = trexOption(st)
    if (tx && st.cash - tx.cost >= pol.reserveM) opts.push(tx)
    if (pol.grounds && licenceLeft(st) > 0) {
      const room = st.grounds.find((g) => g.heads < g.room)
      // how much room a new ground or a stretch is made for: today's shortfall and a quarter (the advisor's hand), or,
      // for a player who breeds, what the IPO will ask
      const roomFor = pol.stock === 'breed' ? Math.max(headsNeeded(st, short), headsNeeded(st, E.ask[6] - projected(st))) : Math.ceil(headsNeeded(st, short) * 1.25)
      if (room) {
        const n = pol.stock === 'breed' ? Math.max(room.heads < 4 ? 4 - room.heads : 0, Math.min(headsNeeded(st, short, room.stars), 2)) : headsNeeded(st, short, room.stars)
        const k = Math.min(n, room.room - room.heads)
        opts.push({ kind: 'buy', g: room, n, guests: k * perHead(room), cost: k * eggPrice(st) })
      } else {
        const full = st.grounds.map((g) => stretchOption(st, g)).filter(Boolean).sort((a, b) => b.room - a.room)[0]
        if (full) {
          const want = Math.min(full.k, Math.ceil(roomFor * E.ground.cellsPerHead / (full.cells / full.k)))
          const o = { ...full, k: want, cells: want * full.cells / full.k, room: Math.floor(want * full.cells / full.k / E.ground.cellsPerHead), cost: want * full.cells / full.k * E.ground.cellM }
          const n = Math.min(o.room, headsNeeded(st, short, o.g.stars))
          opts.push({ ...o, guests: n * perHead(o.g), cost: o.cost + n * eggPrice(st) })
        }
        // a second ground only once the first can grow no more
        if (st.grounds.length < E.ground.most && !full) {
          const o = groundOption(st, Math.max(6, Math.min(roomFor, 25)))
          if (o) { const n = Math.min(o.room, headsNeeded(st, short, o.kept ? 3 : 1)); opts.push({ ...o, guests: n * E.raptor.guests * SHARE[o.kept ? 3 : 1], cost: o.cost + n * eggPrice(st) }) }
        }
      }
    }
    const groundMove = opts.some((o) => o.kind === 'buy' || o.kind === 'stretch' || o.kind === 'ground')
    if (pol.style !== 'follower' || !pol.grounds || !groundMove) {
      for (const sp of ['velociraptor', 'diplodocus', 'triceratops', 'dilophosaurus', 'stegosaurus', 'gallimimus']) {
        if (sp === 'velociraptor' && licenceLeft(st) < SP.velociraptor.heads) continue
        const o = penOption(st, sp, pol.style === 'careful' && SP[sp].hunter ? 'moat' : 'wire')
        if (o && st.cash - o.cost >= pol.reserveM) opts.push(o)
      }
    }
    // the ground's sign shows its one lack, the bowl, while no yard reaches its gate (04 rule 4)
    for (const g of st.grounds.filter((g) => !g.kept)) {
      const y = yardSpot(st, g)
      if (y && st.cash - 6 >= pol.reserveM) opts.push({ kind: 'yard', g, at: y, guests: Math.min(g.heads, g.room) * E.raptor.guests * (SHARE[worksNear(st, g.halt) ? 2 : 3] - SHARE[1]), cost: 6 })
    }
    if (!opts.length) { st.stuck = (st.stuck ?? 0) + 1; st.log.push(`stuck ${short} short, $${st.cash.toFixed(0)}M`); break }
    let pick
    if (pol.style === 'follower') pick = opts.find((o) => o.kind === 'yard') ?? opts.find((o) => o.kind === 'trex') ?? opts.find((o) => o.kind === 'buy') ?? opts.find((o) => o.kind === 'stretch') ?? opts.find((o) => o.kind === 'ground') ?? opts.sort((a, b) => b.guests / b.cost - a.guests / a.cost)[0]
    else pick = opts.sort((a, b) => b.guests / b.cost - a.guests / a.cost)[0]
    if (pick.kind === 'trex') { if (st.cash < pick.cost) break; doTrex(st, pick); st.log.push(`T. rex pen ($${pick.cost.toFixed(0)}M)`) }
    else if (pick.kind === 'pen') { if (st.cash < pick.cost) break; doPen(st, pick); st.log.push(`${pick.species} pen`) }
    else if (pick.kind === 'ground') { const g = doGround(st, pick); st.log.push(`drags a ground ${pick.w}x${pick.h} (room ${g.room})`); const k = buy(st, g, Math.max(pol.stock === 'breed' ? 4 : 0, Math.min(g.room, headsNeeded(st, target - projected(st), g.stars)))); if (k) st.log.push(`buys ${k} at $${eggPrice(st).toFixed(1)}M`); if (!k && guard > 3) break }
    else if (pick.kind === 'yard') { build(st, 'yard', pick.at, 6); pick.g.kept = true; starsOf(st); st.log.push('a yard for its bowl') }
    else if (pick.kind === 'stretch') { if (st.cash < pick.cost - pick.room * eggPrice(st) * 0) { break } doStretch(st, pick); st.log.push(`stretches ground ${st.grounds.indexOf(pick.g) + 1} by ${pick.k} (room ${pick.g.room})`) }
    else if (pick.kind === 'buy') { const k = buy(st, pick.g, pick.n); if (!k) break; st.log.push(`buys ${k} (next $${eggPrice(st).toFixed(1)}M)`) }
  }
  if (pol.armouries === 2 && r >= 5 && st.buildings.filter((b) => b.armoury).length < 2) {
    const s = B(st, 'station').find((b) => !b.armoury)
    if (s && st.cash - ACT.armoury >= pol.reserveM) { s.armoury = true; st.cash -= ACT.armoury; click(st) }
  }
  starsOf(st)
}

// ---------------------------------------------------------------- the Ice Age and the cut (04 section 8, as built)
function waitOf(st) {
  const shortWalk = publicCells(st).every((c) => covered(st, c, 6))
  const two = st.buildings.filter((b) => b.armoury).length >= 2
  const moats = st.pens.filter((q) => SP[q.species].hunter).every((q) => q.fence === 'moat') // grounds aside: my reading
  const kept = st.pens.every((q) => q.kept) && st.grounds.every((g) => g.kept)
  return 3 + [shortWalk, two, moats, kept].filter(Boolean).length
}

// ---------------------------------------------------------------- the night: facts for proxy.mjs
function nightFactsOf(st) {
  const M = NIGHT.cellM, ctl = B(st, 'control')[0], sh = B(st, 'shelter')[0]
  const door = ctl ? centre(ctl) : { x: 4, y: 18 }, out = sh ? centre(sh) : { x: 28, y: 1 }
  const places = []
  for (const q of st.pens) { places.push({ p: { x: q.front.x + 0.5, y: q.front.y + 0.5 } }); places.push({ p: { x: q.back.x + 0.5, y: q.back.y + 0.5 } }) }
  for (const b of st.buildings) if (['yard', 'lab', 'station'].includes(b.kind)) places.push({ p: centre(b) })
  for (const g of st.grounds) places.push({ p: { x: g.gate.x + 0.5, y: g.gate.y + 0.5 }, drive: [{ x: g.halt.x + 0.5, y: g.halt.y + 0.5 }, { x: g.gate.x + 0.5, y: g.gate.y + 0.5 }], ground: g })
  const legOf = (pl) => [pl.p, ...(pl.drive ?? [])]
  const walkOf = (chosen) => {
    const left = [...chosen], pts = [door]
    let at = door
    while (left.length) { left.sort((a, b) => dist(at, a.p) - dist(at, b.p)); const n = left.shift(); pts.push(...legOf(n)); at = pts[pts.length - 1] }
    pts.push(out)
    return pts
  }
  const lenOf = (pts) => pts.slice(1).reduce((s, p, i) => s + dist(pts[i], p), 0) * M * NIGHT.detour
  // rule 12's jobs, with seat E's one change: every ground's halt is a job (design.md rule 9)
  const nearest = [...places].sort((a, b) => dist(door, a.p) - dist(door, b.p))[0]
  const chosen = [...new Set([nearest, ...places.filter((p) => p.ground)])]
  // then each farthest from those chosen, until the walk is in the band (04 section 7: errands added or dropped)
  while (chosen.length < NIGHT.jobs[1] && lenOf(walkOf(chosen)) < NIGHT.walk[0]) {
    const rest = places.filter((p) => !chosen.includes(p))
    if (!rest.length) break
    rest.sort((a, b) => Math.min(...chosen.map((c) => dist(c.p, b.p))) - Math.min(...chosen.map((c) => dist(c.p, a.p))))
    chosen.push(rest.find((p) => lenOf(walkOf([...chosen, p])) <= NIGHT.walk[1]) ?? rest[rest.length - 1])
  }
  const pts = walkOf(chosen), walkM = Math.round(lenOf(pts))
  const segD = (c, a, b) => { const vx = b.x - a.x, vy = b.y - a.y, L = vx * vx + vy * vy; const t = L ? Math.max(0, Math.min(1, ((c.x - a.x) * vx + (c.y - a.y) * vy) / L)) : 0; return Math.hypot(c.x - a.x - t * vx, c.y - a.y - t * vy) }
  const toWalk = (c) => Math.min(...pts.slice(1).map((p, i) => segD(c, pts[i], p))) * M
  const packs = []
  for (const g of st.grounds) {
    const pairs = Math.ceil(g.heads / 2)
    for (let k = 0; k < pairs; k++) {
      const t = (k + 0.5) / pairs
      const c = { x: g.first.x + 0.5 + t * (g.halt.x - g.first.x), y: g.first.y + 0.5 + t * (g.halt.y - g.first.y) }
      const off = ((k % 2) * 2 - 1) * Math.min(1, (Math.min(g.w, g.h) - 1) / 2) // pairs either side of the drive
      if (g.w >= g.h) c.y += off; else c.x += off
      packs.push({ name: `ground ${st.grounds.indexOf(g) + 1}`, raptors: Math.min(2, g.heads - 2 * k), ground: 'open', groundCells: g.w * g.h / pairs, fromDoorM: Math.round(dist(door, c) * M), fromWalkM: Math.round(toWalk(c)) })
    }
  }
  for (const q of st.pens) if (SP[q.species].hunter && !SP[q.species].large && q.out === 'out') {
    const c = { x: q.back.x + 0.5, y: q.back.y + 0.5 }
    packs.push({ name: q.species, raptors: q.species === 'velociraptor' ? 6 : 3, ground: 'pen', groundCells: 9, fromDoorM: Math.round(dist(door, c) * M), fromWalkM: Math.round(toWalk(c)) })
  }
  const large = st.pens.filter((q) => SP[q.species].large || (!SP[q.species].hunter && SP[q.species].nightStrength >= 2)).filter((q) => q.fence !== 'moat')
    .map((q) => { const c = { x: q.front.x + 0.5, y: q.front.y + 0.5 }; return { species: q.species, fromDoorM: Math.round(dist(door, c) * M), fromWalkM: Math.round(toWalk(c)), held: false } })
  const stations = B(st, 'station').map((b) => ({ fromDoorM: Math.round(dist(door, centre(b)) * M), fromWalkM: Math.round(toWalk(centre(b))), armoury: b.armoury }))
  return { name: st.name, walkM, packs, large, stations, jobs: chosen.length, groundJobs: chosen.filter((c) => c.ground).length }
}

// ---------------------------------------------------------------- a whole game, rounds 4 to 6
export function play(p, polName, over = {}) {
  const pol = { ...PLAYERS[polName], ...over }
  const st = stateOf(p, pol)
  st.cash = st.cash0
  st.rand = rng(st.seed * 7919 + 13)
  let bridged = false
  for (const r of [4, 5, 6]) {
    if (r > 4) {
      st.round = r; st.openTo = Math.max(st.openTo, E.maxX[r]); st.cash += E.grant[r] * (bridged ? 0.8 : 1)
      st.deadline = st.day + E.days[r]
    }
    bridged = false
    const opened = st.day, due = st.deadline
    let outcome = null, parts = 0, late = false
    st.log.push(`-- round ${r}: ${E.ask[r]} by day ${st.deadline}`)
    for (let guard = 0; guard < 12 && !outcome; guard++) {
      buildDay(st)
      if (r === 6 && !st.cut) {
        const n = waitOf(st)
        parts += pol.stakePerDay
        if (parts >= n) {
          st.cut = { day: st.day + 1, by: 'part', wait: n, facts: nightFactsOf(st), raptors: raptorsOf(st), guests: guestsOf(st), cash: st.cash }
          st.log.push(`the cut, at part ${n}`)
          st.deadline = st.day + 2 // the morning after: the bell rings two days on (ICE_AGE.morningDays)
          const night = nightOf(st.cut.facts)
          st.cut.night = night
          const kills = Math.round(night.firstTimer.kills), all = st.grounds.reduce((s, g) => s + g.heads, 0)
          for (const g of st.grounds) g.heads -= all ? Math.round(kills * g.heads / all) : 0
        }
      }
      runDay(st)
      const c = counted(st)
      if (r < 6) {
        if (c >= E.ask[r]) { outcome = st.day <= due ? 'first' : late ? 'late' : 'bridge'; if (late) st.cash -= 3 }
        else if (st.day >= st.deadline) {
          if (!late && !bridged && c >= 0.9 * E.ask[r]) { late = true; st.deadline += 1 }
          else if (!bridged) { bridged = true; late = false; st.deadline += 2; st.cash += 10; st.openTo = Math.max(st.openTo, Math.min(E.maxX[r + 1] ?? W - 1, st.openTo + 2)) }
          else outcome = 'missed'
        }
      } else if (st.day >= st.deadline) outcome = c >= E.ask[r] ? 'first' : 'missed'
    }
    if (r === 6 && !st.cut) st.cut = { day: st.day, by: 'bell', wait: waitOf(st), facts: nightFactsOf(st), raptors: raptorsOf(st), guests: guestsOf(st), cash: st.cash }
    if (r === 6 && !st.cut.night) st.cut.night = nightOf(st.cut.facts)
    st.record.push({ round: r, outcome: outcome ?? 'missed', days: st.day - opened, counted: counted(st) })
    st.log.push(`   round ${r} ${outcome ?? 'missed'} on day ${st.day}: ${counted(st)} of ${E.ask[r]}, $${st.cash.toFixed(0)}M`)
  }
  return st
}
function raptorsOf(st) {
  const pens = st.pens.filter((q) => q.species === 'velociraptor').length * 6, grounds = st.grounds.reduce((s, g) => s + g.heads, 0)
  const outPens = st.pens.filter((q) => q.species === 'velociraptor' && q.out === 'out').length * 6
  return { pens, grounds, owned: pens + grounds, out: outPens + grounds }
}

// ---------------------------------------------------------------- the table
const SEEDS = Array.from({ length: 20 }, (_, i) => i + 1)
const med = (xs) => { const s = [...xs].sort((a, b) => a - b); return s.length ? s[Math.floor((s.length - 1) / 2)] : NaN }
const pct = (xs) => Math.round((100 * xs.filter(Boolean).length) / xs.length)
const rng3 = (xs) => `${med(xs)} [${Math.min(...xs)}-${Math.max(...xs)}]`

function main() {
  const builders = ['follower', 'optimiser', 'careful']
  const games = {}
  for (const b of builders) games[b] = SEEDS.map((s) => play(parkFile(`${b}-${s}`), b))
  games.pensOnly = builders.flatMap((b) => SEEDS.map((s) => play(parkFile(`${b}-${s}`), 'pensOnly')))
  games.firstTimer = SEEDS.map((s) => play(parkFile(`follower-${s}`), 'firstTimer'))
  // buy against breed: the follower's choices on every builder's park, stock bought to the ask or left to breed
  const duelLog = []
  const duel = builders.flatMap((b) => SEEDS.map((s) => {
    const a = play(parkFile(`${b}-${s}`), 'follower', { stock: 'buy' }), z = play(parkFile(`${b}-${s}`), 'follower', { stock: 'breed' })
    const met = (g) => g.record.filter((x) => x.outcome === 'first').length
    const score = (g) => met(g) * 1000 + g.cut.cash
    duelLog.push({ park: `${b}-${s}`, buy: met(a), breed: met(z), cash: Math.round(z.cut.cash - a.cut.cash) })
    return score(a) > score(z) ? 'buy' : score(z) > score(a) ? 'breed' : 'tie'
  }))
  const rows = []
  const row = (thing, who, value, target, ok) => rows.push([thing, who, value, target, ok === null ? '-' : ok ? 'yes' : 'NO'])
  // the floor: 22 owned (the brief: the night needs about 22 to 27); 17 in reach (need.md: under 17 the first-timer loses
  // under 3 of 100). A careful park's raptors behind a moat are owned and held: the order kept (04 section 8).
  const FLOOR = 22, REACH = 17
  for (const b of [...builders, 'firstTimer']) {
    const gs = games[b]
    const own = gs.map((g) => g.cut.raptors.owned), reach = gs.map((g) => g.cut.night.inReach)
    row('1 floor at the cut', b, `owned ${rng3(own)} (pens ${med(gs.map((g) => g.cut.raptors.pens))}, grounds ${med(gs.map((g) => g.cut.raptors.grounds))}); in reach ${rng3(reach)}`, `${FLOOR}+ owned, ${REACH}+ in reach`, own.every((x) => x >= FLOOR) && reach.every((x) => x >= REACH))
  }
  for (const b of [...builders, 'firstTimer']) {
    const gs = games[b]
    const first = [4, 5, 6].map((r) => pct(gs.map((g) => g.record.find((x) => x.round === r).outcome === 'first')))
    const target = b === 'follower' ? '60-80 each' : b === 'optimiser' ? '85-95 each' : 'none (04)'
    const ok = b === 'follower' ? first.every((x) => x >= 60 && x <= 80) : b === 'optimiser' ? first.every((x) => x >= 85 && x <= 95) : null
    row('2 rounds 4/5/6 met first, %', b, first.join(' / '), target, ok)
  }
  const pr4 = games.pensOnly.map((g) => g.record[0].outcome === 'first' || g.record[0].outcome === 'late' || g.record[0].outcome === 'bridge')
  row('2 round 4 met with pens alone', 'pensOnly', `${pr4.filter(Boolean).length} of ${pr4.length} parks (best ${Math.max(...games.pensOnly.map((g) => g.record[0].counted))} of ${E.ask[4]})`, '0', pr4.every((x) => !x))
  if (process.env.DUEL) console.log(duelLog.map((d) => `${d.park} ${d.buy}/${d.breed} ${d.cash}`).join('\n'))
  const buyW = duel.filter((x) => x === 'buy').length, breedW = duel.filter((x) => x === 'breed').length
  row('3 buy or breed wins', 'follower x 60', `buy ${buyW}, breed ${breedW}, tie ${duel.length - buyW - breedW}`, 'neither all', buyW > 0 && breedW > 0)
  const ft = games.firstTimer.map(minutesOf)
  row('4 first half, first-timer, min', 'firstTimer', `${rng3(ft.map((m) => m.pace))} at stranger I's pace; ${rng3(ft.map((m) => m.guess))} at the drafts'`, '04: 15-25; today 144 (I)', null)
  for (const b of [...builders, 'firstTimer']) {
    const ns = games[b].map((g) => g.cut.night)
    const lost = ns.map((n) => Math.round(n.firstTimer.lostOf100)), sk = ns.map((n) => Math.round(n.skilled.lostOf100))
    const inWin = ns.filter((n) => n.firstTimer.lostOf100 >= 3 && n.firstTimer.lostOf100 <= 20 && n.skilled.lostOf100 <= 5).length
    row('5 night (proxy)', b, `met ${rng3(ns.map((n) => n.met))} of 12; ft lost ${rng3(lost)}; sk lost ${rng3(sk)}; walk ${med(ns.map((n) => n.walkM))} m`, 'ft 3-20, sk <=5; 10/12', inWin === ns.length)
  }
  const w = [0, 1, 2, 3, 4].map((i) => Math.max(...rows.map((r) => String(r[i]).length)))
  const line = (r) => r.map((c, i) => String(c).padEnd(w[i])).join('  ').trimEnd()
  console.log(line(['thing the round must show', 'who', 'seat E', 'target', 'met']))
  for (const r of rows) console.log(line(r))
  const allNights = [...builders, 'firstTimer'].flatMap((b) => games[b].map((g) => g.cut.night))
  const missed = {}
  for (const n of allNights) for (const t of n.targets) if (t.met === false) missed[t.name] = (missed[t.name] ?? 0) + 1
  console.log(`night targets missed, of ${allNights.length} parks: ${Object.entries(missed).map(([k, v]) => `${k} ${v}`).join('; ')}`)
  const gj = [...builders].flatMap((b) => games[b].map((g) => `${g.cut.facts.groundJobs}/${g.grounds.length}`))
  console.log(`grounds whose halt is one of the night's jobs (per park, halts/grounds): ${Object.entries(gj.reduce((m, x) => ((m[x] = (m[x] ?? 0) + 1), m), {})).map(([k, v]) => `${k} on ${v}`).join(', ')}`)
  timeline(games.firstTimer[0])
}

// ---------------------------------------------------------------- a first-timer's minutes (design.md section 7)
// Rounds 1 to 3 as stranger I measured them (research: builder.md section 4: 4.5, 16, 52). Rounds 4 to 6 built from
// the same play: today's 18, 32 and 20 minutes, less ~25 lost on scenes, plus this design's clicks at I's pace
// (83 active minutes over the follower's 35 clicks and 11 days: 2.0 min a click, a guess drawn from measures), plus
// lost time on the first ground (4 min: a guess from stranger L's 2 to 4 minute losses on the stake and a yard).
function minutesOf(g) {
  const clicks = g.clicks[4] + g.clicks[5] + g.clicks[6], days = g.record.reduce((s, r) => s + r.days, 0)
  const todayClicks = 8 + 6 + 9.5, todayDays = 2 + 1 + 3
  const pace = 72.5 + (18 + 32 + 20 - 25) + (clicks - todayClicks) * 2.0 + (days - todayDays) * 1.0 + 4 + g.slips * 1
  const guess = (2 + 3 + 6.5 + clicks) * 0.5 + (1 + 1 + 3 + days) * (10 / 60) + 9 * (12 / 60) + 4 + g.slips * 1
  return { pace: Math.round(pace), guess: Math.round(guess) }
}
function timeline(g) {
  const m = minutesOf(g)
  console.log(`\nfirst-timer on ${g.name} (rounds 4 to 6; ${m.pace} min to the end at stranger I's pace, ${m.guess} at the drafts'):`)
  for (const l of g.log) console.log(`  ${l}`)
}

if (process.argv[1] && new URL(import.meta.url).pathname === process.argv[1]) main()
