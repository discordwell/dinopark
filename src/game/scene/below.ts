/**
 * His keepers' tunnels by night as a picture (R465), from the same pieces the rules walk on (core/land/place/below.ts): walls of poured concrete with a painted foot, a gravel floor, a low ceiling with the lamp in every square; the stair up to a
 * round door and the hump of turf it stands in; the arch at a yard with the bars the alarm let down; and the iron grates, open to the sky.
 */
import type { Cut, V } from '../../assets/looks/brochure/index.ts'
import { tile } from '../../assets/looks/brochure/index.ts'
import type { LandBelow, LandGrate, LandTunnel, LandTunnelDoor, LandTunnelMouth, LandTunnelWall } from '../../contract/land.ts'
import { LAND } from '../../core/data/land.ts'
import { boxOfPiece, floorOfPiece, halfOfGrate, humpsBelow, lampsBelow } from '../../core/land/place/below.ts'
import { heightOn } from '../../level/built.ts'

const T = LAND.tunnel
const INK = { ring: ['#89806a', '#6b6556'], wall: ['#a79f8b', '#9c947f', '#b0a893'], foot: '#c9a24a', floor: '#8d8674', ceiling: '#8f8977', rib: '#7c7665', tread: '#a39b86', edge: '#f1e6bf', steel: '#5d6a70', paint: '#d8b04c', turf: '#6f9a55', stone: '#cdbf9a', dark: '#1d2427', lamp: '#ffe9a8', cage: '#4b5458' } as const

type Put = (x: number, z: number, draw: (m: Cut) => void) => void
/** From either side alike. */
const sheet = (m: Cut, ink: string, a: V, b: V, c: V, d: V): void => { m.quad(ink, a, b, c, d); m.quad(ink, d, c, b, a) }

/** Everything of a zone's tunnels, laid into the patches of the ground it lies under. */
export function drawBelow(below: LandBelow, put: Put): void {
  for (const t of below.tunnels) put((t.a[0] + t.b[0]) / 2, (t.a[1] + t.b[1]) / 2, (m) => piece(m, t, below.grates.filter((g) => g.cell === t.cell)))
  for (const w of below.walls) put((w.a.x + w.b.x) / 2, (w.a.z + w.b.z) / 2, (m) => side(m, w, below))
  for (const d of below.doors) put(d.at.x, d.at.z, (m) => { hump(m, d, below); ring(m, d) })
  for (const q of below.mouths) put(q.at.x, q.at.z, (m) => arch(m, q))
  for (const l of lampsBelow(below)) put(l.at.x, l.at.z, (m) => lamp(m, l))
  for (const g of below.grates) put(g.at.x, g.at.z, (m) => grate(m, g))
}

/** Floor and ceiling of a piece, its stair where it is one, and the lamp in the middle of a square. */
function piece(m: Cut, t: LandTunnel, grates: readonly LandGrate[]): void {
  const { min, max } = boxOfPiece(t), high = (x: number, z: number, up = 0): V => [x, floorOfPiece(t, x, z) + up, z]
  m.surface = tile.outcrop
  // The ceiling is open where a grate lies: in strips about it.
  const holes = grates.map(({ at, ...g }) => ({ at, half: halfOfGrate(g) })).filter(({ at, half }) => at.x + half.x > min.x && at.x - half.x < max.x && at.z + half.z > min.z && at.z - half.z < max.z)
  const xs = [...new Set([min.x, max.x, ...holes.flatMap(({ at, half }) => [at.x - half.x, at.x + half.x])])].filter((x) => x >= min.x && x <= max.x).sort((a, b) => a - b), zs = [...new Set([min.z, max.z, ...holes.flatMap(({ at, half }) => [at.z - half.z, at.z + half.z])])].filter((z) => z >= min.z && z <= max.z).sort((a, b) => a - b)
  for (let i = 0; i + 1 < xs.length; i++) for (let j = 0; j + 1 < zs.length; j++) {
    const [x0, x1, z0, z1] = [xs[i]!, xs[i + 1]!, zs[j]!, zs[j + 1]!], x = (x0 + x1) / 2, z = (z0 + z1) / 2
    if (holes.some(({ at, half }) => Math.abs(x - at.x) < half.x && Math.abs(z - at.z) < half.z)) continue
    sheet(m, INK.ceiling, high(x0, z0, T.high), high(x1, z0, T.high), high(x1, z1, T.high), high(x0, z1, T.high))
  }
  const [dx, dz] = [t.b[0] - t.a[0], t.b[1] - t.a[1]], long = Math.hypot(dx, dz), rise = t.b[2] - t.a[2], yaw = Math.atan2(dx, dz)
  if (t.id.endsWith(':stair') && Math.abs(rise) > 0.5) {
    const n = Math.max(2, Math.round(Math.abs(rise) / 0.19))
    for (let k = 0; k < n; k++) m.at([t.a[0] + (dx * (k + 0.5)) / n, t.a[2] + (rise * (k + 1)) / n, t.a[1] + (dz * (k + 0.5)) / n], yaw, () => {
      m.box(INK.tread, 0, -0.2, 0, t.half * 2, 0.4, long / n + 0.02)
      m.box(INK.edge, 0, 0.012, (rise > 0 ? -1 : 1) * (long / n / 2 - 0.05), t.half * 2 - 0.1, 0.03, 0.08)
    })
  } else sheet(m, INK.floor, high(min.x, min.z), high(min.x, max.z), high(max.x, max.z), high(max.x, min.z))
}

/** A caged lamp under the ceiling. */
function lamp(m: Cut, { at: { x, z }, y }: ReturnType<typeof lampsBelow>[number]): void {
  m.surface = tile.enamel
  m.box(INK.cage, x, y - 0.04, z, 0.34, 0.08, 0.34)
  m.surface = tile.evening
  m.box(INK.lamp, x, y - 0.15, z, 0.18, 0.14, 0.18)
}

/** One side of it, in bays with a rib between, its foot painted. */
function side(m: Cut, w: LandTunnelWall, below: LandBelow): void {
  const [dx, dz] = [w.b.x - w.a.x, w.b.z - w.a.z], long = Math.hypot(dx, dz)
  if (long < 0.05) return
  const mid = { x: (w.a.x + w.b.x) / 2, z: (w.a.z + w.b.z) / 2 }, its = below.tunnels.find((t) => { const b = boxOfPiece(t); return mid.x > b.min.x - 0.02 && mid.x < b.max.x + 0.02 && mid.z > b.min.z - 0.02 && mid.z < b.max.z + 0.02 })
  if (its === undefined) return
  const at = (t: number, up: number): V => { const [x, z] = [w.a.x + dx * t, w.a.z + dz * t]; return [x, floorOfPiece(its, x, z) + up, z] }, n = Math.max(1, Math.round(long / 2.4))
  for (let k = 0; k < n; k++) {
    const [t0, t1] = [k / n, (k + 1) / n]
    m.surface = tile.outcrop
    sheet(m, INK.wall[(k + Math.round(w.a.x + w.a.z)) % 3]!, at(t0, 0.34), at(t1, 0.34), at(t1, T.high), at(t0, T.high))
    m.surface = tile.enamel
    sheet(m, INK.foot, at(t0, 0), at(t1, 0), at(t1, 0.34), at(t0, 0.34))
    if (k > 0) m.beam(INK.rib, at(t0, 0), at(t0, T.high), 0.09)
  }
  if (long > 2) m.beam(INK.steel, at(0.02, 1.86), at(0.98, 1.86), 0.05)
}

/**
 * The hump of turf over the passages that come up to a door, from the pen: the same boxes the rules stand him on (`humpsBelow`), with a low crown, and sides that lean out a hand's breadth to the pen's ground. One arch of its own over the door till 2027-01-01, it hung down into a passage that
 * came in level, stood out past the ring to both sides, and left the way beside the stair bare: walls one saw nothing of.
 */
function hump(m: Cut, d: LandTunnelDoor, below: LandBelow): void {
  const boxes = below.tunnels.filter((t) => Math.abs(t.a[0] - d.at.x) < 30 && Math.abs(t.a[1] - d.at.z) < 30).map(boxOfPiece), tops = humpsBelow({ ...below, doors: [d] })
  const inside = (x: number, z: number): boolean => boxes.some(({ min, max }) => x > min.x && x < max.x && z > min.z && z < max.z)
  m.surface = tile.mound
  for (const s of tops) {
    const { min, max } = s.box, [cx, cz, hx, hz] = [(min.x + max.x) / 2, (min.z + max.z) / 2, (max.x - min.x) / 2, (max.z - min.z) / 2], top = (x: number, z: number): number => heightOn(s, { x: Math.max(min.x, Math.min(max.x, x)), z: Math.max(min.z, Math.min(max.z, z)) })
    // Its crown, along the middle of its longer side.
    const long = hx >= hz, [u, v] = long ? [hx, hz] : [hz, hx], n = Math.max(1, Math.round((2 * u) / HUMP.every)), on = (a: number, b: number, y: number): V => (long ? [cx + a, y, cz + b] : [cx + b, y, cz + a]), y = (a: number, b: number): number => (long ? top(cx + a, cz + b) : top(cx + b, cz + a))
    for (let k = 0; k < n; k++) {
      const [a0, a1] = [-u + (2 * u * k) / n, -u + (2 * u * (k + 1)) / n]
      for (const w of [-1, 1]) {
        const mid = on((a0 + a1) / 2, w * (v + HUMP.beside), 0), at = (off: number): boolean => [a0 + 0.02, (a0 + a1) / 2, a1 - 0.02].some((a) => { const p = on(a, w * (v + off), 0); return inside(p[0], p[2]) }), joins = at(HUMP.beside), e = w * (v + (joins ? HUMP.laps : 0.06))
        sheet(m, INK.turf, on(a0, 0, y(a0, 0) + HUMP.crown), on(a1, 0, y(a1, 0) + HUMP.crown), on(a1, e, y(a1, e)), on(a0, e, y(a0, e)))
        if (!joins) { slope(a0, a1, e, w, on, y); continue }
        // Where the passage itself goes on there is no side; beside another that lies lower, or under the ground, it goes straight down between the two.
        if (at(0.02)) continue
        const beside = Math.max(d.y - 0.25, ...tops.filter(({ box: b }) => mid[0] > b.min.x && mid[0] < b.max.x && mid[2] > b.min.z && mid[2] < b.max.z).map((o) => heightOn(o, { x: mid[0], z: mid[2] })))
        if (beside < y((a0 + a1) / 2, e) - 0.04) sheet(m, INK.turf, on(a0, e, y(a0, e)), on(a1, e, y(a1, e)), on(a1, e, beside), on(a0, e, beside))
      }
    }
    for (const w of [-1, 1]) {
      const end = on(w * (u + HUMP.beside), 0, 0)
      // Before the door stands its ring; where another piece goes on there is no end.
      if (inside(end[0], end[2]) || Math.hypot(end[0] - d.at.x, end[2] - d.at.z) < 0.6) continue
      slope(-v - 0.06, v + 0.06, w * (u + 0.02), w, (a, b, h) => on(b, a, h), (a, b) => y(b, a))
    }
  }
  /** One side of it, from its edge down to under the pen's ground. */
  function slope(a0: number, a1: number, e: number, w: number, on: (a: number, b: number, y: number) => V, y: (a: number, b: number) => number): void {
    const foot = d.y - 0.25, rows = HUMP.leans.map(([share, out]) => (a: number): V => on(a, e + w * out, foot + (y(a, e) - foot) * share))
    for (let r = 0; r + 1 < rows.length; r++) sheet(m, INK.turf, rows[r]!(a0), rows[r]!(a1), rows[r + 1]!(a1), rows[r + 1]!(a0))
  }
}
/** Metres: how finely it is cut, how much higher its middle is, how far off a side another passage counts as joining it and how far its turf then goes over to that; and its sides, each row by its share of the height and how far it stands out. */
const HUMP = { every: 0.6, crown: 0.1, beside: 0.3, laps: 0.11, leans: [[1, 0], [0.62, 0.13], [0, 0.3]] } as const

/** The ring of concrete a round door shuts in, weathered dark: it is to be found and not to shine. Its leaf is a thing of the view's (gate.round). */
function ring(m: Cut, d: LandTunnelDoor): void {
  const yaw = Math.atan2(d.out.x, d.out.z), r = T.high / 2 + 0.02, n = 16
  m.at([d.at.x, d.y + r, d.at.z], yaw, () => {
    m.surface = tile.outcrop
    for (let k = 0; k < n; k++) {
      const [a, b] = [(2 * Math.PI * k) / n, (2 * Math.PI * (k + 1)) / n], p = (t: number, q: number, z: number): V => [Math.cos(t) * q, Math.sin(t) * q, z]
      sheet(m, INK.ring[k % 2]!, p(a, r, 0.16), p(b, r, 0.16), p(b, r + T.ring, 0.16), p(a, r + T.ring, 0.16))
      sheet(m, INK.ring[1], p(a, r, 0.16), p(b, r, 0.16), p(b, r, -0.24), p(a, r, -0.24))
    }
  })
}

/** A yard's arch of cut stone over the foot of its ramp, and the winch of its bars, which are a thing of the view's (gate.bars). */
function arch(m: Cut, q: LandTunnelMouth): void {
  const yaw = Math.atan2(q.out.x, q.out.z), half = q.half
  m.at([q.at.x, q.y, q.at.z], yaw, () => {
    m.surface = tile.outcrop
    for (const s of [-1, 1]) for (let k = 0; k < 4; k++) m.box(k % 2 === 0 ? INK.stone : INK.wall[2], s * (half + 0.28), 0.3 + k * 0.6, 0.1, 0.56, 0.58, 0.6)
    for (let k = -3; k <= 3; k++) m.box(k % 2 === 0 ? INK.stone : INK.wall[2], k * 0.55, T.high + 0.32 + 0.16 * (1 - (k / 3) ** 2), 0.1, 0.53, 0.62, 0.6)
    m.surface = tile.enamel
    // The winch, inside, at a hand's height.
    m.box(INK.steel, half - 0.12, 1.12, -0.34, 0.18, 0.42, 0.3)
    m.beam(INK.paint, [half - 0.24, 1.12, -0.34], [half - 0.24, 1.36, -0.5], 0.05)
  })
}

/** The frame of an iron grate in the ground, and its shaft down to the tunnel's ceiling; the iron is a thing of the view (core/view/holeView.ts), for a heavy one may break it. */
function grate(m: Cut, g: LandGrate): void {
  const { x, z } = g.at, { x: X, z: Z } = halfOfGrate(g), roof = g.floor + T.high
  m.surface = tile.outcrop
  for (const [a, b] of [[[-X, -Z], [X, -Z]], [[X, -Z], [X, Z]], [[X, Z], [-X, Z]], [[-X, Z], [-X, -Z]]] as const) sheet(m, INK.wall[0], [x + a[0], roof, z + a[1]], [x + b[0], roof, z + b[1]], [x + b[0], g.top + 0.05, z + b[1]], [x + a[0], g.top + 0.05, z + a[1]])
  for (const s of [-1, 1]) { m.box(INK.stone, x + s * (X + 0.1), g.top + 0.02, z, 0.26, 0.14, 2 * Z + 0.46); m.box(INK.stone, x, g.top + 0.02, z + s * (Z + 0.1), 2 * X + 0.46, 0.14, 0.26) }
}
