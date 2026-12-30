/**
 * His keepers' tunnels by night as a picture (R465), from the same pieces the rules walk on (core/land/place/below.ts): walls of poured concrete with a painted foot, a gravel floor, a low ceiling with the lamp in every square; the stair up to a
 * round door and the hump of turf it stands in; the arch at a yard with the bars the alarm let down; and the iron grates, open to the sky.
 */
import type { Cut, V } from '../../assets/looks/brochure/index.ts'
import { tile } from '../../assets/looks/brochure/index.ts'
import type { LandBelow, LandGrate, LandTunnel, LandTunnelDoor, LandTunnelMouth, LandTunnelWall } from '../../contract/land.ts'
import { LAND } from '../../core/data/land.ts'
import { boxOfPiece, floorOfPiece, halfOfGrate } from '../../core/land/place/below.ts'

const T = LAND.tunnel
const INK = { wall: ['#a79f8b', '#9c947f', '#b0a893'], foot: '#c9a24a', floor: '#8d8674', ceiling: '#8f8977', rib: '#7c7665', tread: '#a39b86', edge: '#f1e6bf', steel: '#5d6a70', paint: '#d8b04c', turf: '#6f9a55', stone: '#cdbf9a', dark: '#1d2427', lamp: '#ffe9a8', cage: '#4b5458', paw: '#f3e8c6', iron: '#3f474a' } as const

type Put = (x: number, z: number, draw: (m: Cut) => void) => void
/** From either side alike. */
const sheet = (m: Cut, ink: string, a: V, b: V, c: V, d: V): void => { m.quad(ink, a, b, c, d); m.quad(ink, d, c, b, a) }

/** Everything of a zone's tunnels, laid into the patches of the ground it lies under. */
export function drawBelow(below: LandBelow, put: Put): void {
  for (const t of below.tunnels) put((t.a[0] + t.b[0]) / 2, (t.a[1] + t.b[1]) / 2, (m) => piece(m, t, below.grates.filter((g) => g.cell === t.cell)))
  for (const w of below.walls) put((w.a.x + w.b.x) / 2, (w.a.z + w.b.z) / 2, (m) => side(m, w, below))
  for (const d of below.doors) put(d.at.x, d.at.z, (m) => { hump(m, d); roundDoor(m, d) })
  for (const q of below.mouths) put(q.at.x, q.at.z, (m) => arch(m, q))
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
  if (!t.id.endsWith(':middle')) return
  // A caged lamp under the ceiling, on its conduit.
  const [x, z, y] = [(min.x + max.x) / 2, (min.z + max.z) / 2, t.a[2] + T.high]
  m.surface = tile.enamel
  m.box(INK.cage, x, y - 0.04, z, 0.34, 0.08, 0.34)
  const was = m.surface
  m.surface = tile.evening
  m.box(INK.lamp, x, y - 0.15, z, 0.18, 0.14, 0.18)
  m.surface = was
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

/** The hump of turf over a door and the way behind it, from the pen: highest over the door. */
function hump(m: Cut, d: LandTunnelDoor): void {
  const back = { x: -d.out.x, z: -d.out.z }, side_ = { x: -d.out.z, z: d.out.x }, on = (u: number, v: number, y: number): V => [d.at.x + back.x * u + side_.x * v, d.y + y, d.at.z + back.z * u + side_.z * v]
  m.surface = tile.mound
  const rows = [[0, 2.75, 1.75], [1.6, 2.6, 1.8], [3.2, 1.9, 1.9], [T.door.in, 0.9, 2.1]] as const, arc = 8
  for (let i = 0; i + 1 < rows.length; i++) for (let k = 0; k < arc; k++) {
    const p = (r: (typeof rows)[number], q: number): V => { const a = (Math.PI * q) / arc; return on(r[0], -Math.cos(a) * r[2], Math.sin(a) ** 0.8 * r[1]) }
    sheet(m, INK.turf, p(rows[i]!, k), p(rows[i]!, k + 1), p(rows[i + 1]!, k + 1), p(rows[i + 1]!, k))
  }
}

/** A round leaf of steel with a paw on it in a ring of concrete; ajar where the pen's animal is out. */
function roundDoor(m: Cut, d: LandTunnelDoor): void {
  const yaw = Math.atan2(d.out.x, d.out.z), r = T.high / 2 + 0.02, ring = 16
  m.at([d.at.x, d.y + r, d.at.z], yaw, () => {
    m.surface = tile.outcrop
    for (let k = 0; k < ring; k++) {
      const [a, b] = [(2 * Math.PI * k) / ring, (2 * Math.PI * (k + 1)) / ring], p = (t: number, q: number, z: number): V => [Math.cos(t) * q, Math.sin(t) * q, z]
      sheet(m, k % 2 === 0 ? INK.stone : INK.wall[1], p(a, r, 0.16), p(b, r, 0.16), p(b, r + 0.5, 0.16), p(a, r + 0.5, 0.16))
      sheet(m, INK.wall[2], p(a, r, 0.16), p(b, r, 0.16), p(b, r, -0.24), p(a, r, -0.24))
    }
  })
  const leaf = (): void => {
    m.surface = tile.enamel
    for (let k = 0; k < ring; k++) { const [a, b] = [(2 * Math.PI * k) / ring, (2 * Math.PI * (k + 1)) / ring]; for (const z of [0.05, -0.05]) sheet(m, INK.steel, [0, 0, z], [Math.cos(a) * r, Math.sin(a) * r, z], [Math.cos(b) * r, Math.sin(b) * r, z], [0, 0, z]) }
    for (const z of [0.09, -0.09]) {
      m.box(INK.paw, 0, -0.14, z, 0.42, 0.32, 0.03)
      for (const [x, y] of [[-0.3, 0.14], [-0.1, 0.27], [0.1, 0.27], [0.3, 0.14]] as const) m.box(INK.paw, x, y, z, 0.13, 0.17, 0.03)
      m.box(INK.paint, 0.72, -0.05, z, 0.09, 0.42, 0.1)
    }
  }
  // Open it stands back against the stair's side.
  if (d.open === true) m.at([d.at.x - d.out.z * -r, d.y + r, d.at.z + d.out.x * -r], yaw + 1.9, () => m.at([r, 0, 0], 0, leaf)); else m.at([d.at.x, d.y + r, d.at.z], yaw, leaf)
}

/** A yard's arch of cut stone over the foot of its ramp, and the bars in it. */
function arch(m: Cut, q: LandTunnelMouth): void {
  const yaw = Math.atan2(q.out.x, q.out.z), half = q.half
  m.at([q.at.x, q.y, q.at.z], yaw, () => {
    m.surface = tile.outcrop
    for (const s of [-1, 1]) for (let k = 0; k < 4; k++) m.box(k % 2 === 0 ? INK.stone : INK.wall[2], s * (half + 0.28), 0.3 + k * 0.6, 0.1, 0.56, 0.58, 0.6)
    for (let k = -3; k <= 3; k++) m.box(k % 2 === 0 ? INK.stone : INK.wall[2], k * 0.55, T.high + 0.32 + 0.16 * (1 - (k / 3) ** 2), 0.1, 0.53, 0.62, 0.6)
    m.surface = tile.enamel
    for (let x = -half + 0.16; x < half; x += 0.24) m.beam(INK.iron, [x, 0.02, 0], [x, T.high, 0], 0.045)
    for (const y of [0.3, 1.15, 2]) m.beam(INK.iron, [-half, y, 0], [half, y, 0], 0.055)
    // The winch, inside, at a hand's height.
    m.box(INK.steel, half - 0.12, 1.12, -0.34, 0.18, 0.42, 0.3)
    m.beam(INK.paint, [half - 0.24, 1.12, -0.34], [half - 0.24, 1.36, -0.5], 0.05)
  })
}

/** An iron grate in the ground, and its shaft down to the tunnel's ceiling. */
function grate(m: Cut, g: LandGrate): void {
  const { x, z } = g.at, { x: X, z: Z } = halfOfGrate(g), roof = g.floor + T.high, top = g.top + 0.03
  m.surface = tile.outcrop
  for (const [a, b] of [[[-X, -Z], [X, -Z]], [[X, -Z], [X, Z]], [[X, Z], [-X, Z]], [[-X, Z], [-X, -Z]]] as const) sheet(m, INK.wall[0], [x + a[0], roof, z + a[1]], [x + b[0], roof, z + b[1]], [x + b[0], g.top + 0.05, z + b[1]], [x + a[0], g.top + 0.05, z + a[1]])
  for (const s of [-1, 1]) { m.box(INK.stone, x + s * (X + 0.1), g.top + 0.02, z, 0.26, 0.14, 2 * Z + 0.46); m.box(INK.stone, x, g.top + 0.02, z + s * (Z + 0.1), 2 * X + 0.46, 0.14, 0.26) }
  // Its bars go across the tunnel, on two beams along it.
  const [across, along] = [T.grate.across, T.grate.along], at = (u: number, v: number, y: number): V => (g.northSouth ? [x + u, y, z + v] : [x + v, y, z + u])
  m.surface = tile.enamel
  for (let v = -along + 0.12; v < along; v += 0.22) m.beam(INK.iron, at(-across, v, top), at(across, v, top), 0.05)
  for (const u of [-across / 2, across / 2]) m.beam(INK.iron, at(u, -along, top - 0.05), at(u, along, top - 0.05), 0.06)
}
