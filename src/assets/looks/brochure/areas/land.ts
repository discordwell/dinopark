// The island the areas lie on: one shore round all of them, wild land between, the roads, the town's shadow (its houses: game/areas/ourTown.ts). Drawn once; the
// ground of an area that is the player's is laid over it by the screen. Everything in island metres.
import type { AssetInstance } from '../../../../contract/assets.ts'
import { NO_TREE, SITS } from '../../../../core/data/landmarks.ts'
import { lookStock } from '../press.ts'
import { Cut, cream, ink, instance, paper, random, tau, type V } from '../ink.ts'
import { flat } from '../terrain.ts'
import { palm, patch, type Terrain } from '../island/land.ts'

export type AreaLand = 'shore' | 'meadow' | 'plain' | 'cliff' | 'high' | 'forest'
export interface LandArea { readonly id: string; readonly x: number; readonly z: number; readonly land: AreaLand; /** Its site is drawn by the screen (ours, or for sale). */ readonly drawn: boolean }
export type Line = readonly (readonly [number, number])[]
export interface IslandPlan { readonly areas: readonly LandArea[]; readonly town: { readonly x: number; readonly z: number }; readonly roads: readonly Line[] }

const SITE = { w: 720, d: 480 }
const biome: Readonly<Record<AreaLand, { terrain: Terrain; inks: readonly [string, string, string, string]; trees: number }>> = {
  shore: { terrain: 'grass', inks: ['#9bd65c', '#8ccb56', '#b2e067', '#c9ea85'], trees: 0.3 },
  meadow: { terrain: 'grass', inks: ['#8fd458', '#7ecb53', '#a5de5d', '#b6e971'], trees: 0.34 },
  plain: { terrain: 'scrub', inks: ['#dfc06d', '#d6b05f', '#e9cf7f', '#f6df95'], trees: 0.5 },
  cliff: { terrain: 'high', inks: ['#a6d0a0', '#93c39c', '#bcdcae', '#d6e8c0'], trees: 0.44 },
  high: { terrain: 'high', inks: ['#93cdad', '#81c5ab', '#a5d5b4', '#d0e4bd'], trees: 0.5 },
  forest: { terrain: 'forest', inks: ['#41ac68', '#3ea764', '#52bb66', '#6ac659'], trees: 0.96 },
}

const inRect = (x: number, z: number, a: { readonly x: number; readonly z: number }, by: number): boolean => x > a.x - by && x < a.x + SITE.w + by && z > a.z - by && z < a.z + SITE.d + by
const away = (x: number, z: number, a: { readonly x: number; readonly z: number }): number => Math.hypot(Math.max(a.x - x, 0, x - a.x - SITE.w), Math.max(a.z - z, 0, z - a.z - SITE.d))
const toRoad = (x: number, z: number, roads: readonly Line[]): number => {
  let least = Infinity
  for (const line of roads) for (let i = 1; i < line.length; i++) {
    const [ax, az] = line[i - 1]!, [bx, bz] = line[i]!
    const dx = bx - ax, dz = bz - az
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)))
    least = Math.min(least, Math.hypot(x - ax - t * dx, z - az - t * dz))
  }
  return least
}

/** The wild land lies this far under an area's own ground, so the two never fight for the picture. */
const LOW = -1.4
const RAYS = 240
/** The shore: how far the land runs from the island's middle along each of RAYS bearings, every site and the town well inside. */
export function shoreOf(plan: IslandPlan): { readonly x: number; readonly z: number; readonly reach: readonly number[] } {
  const boxes = [...plan.areas.map((a) => ({ x: a.x, z: a.z, w: SITE.w, d: SITE.d })), { x: plan.town.x - 170, z: plan.town.z - 120, w: 340, d: 240 }]
  const x0 = Math.min(...boxes.map((b) => b.x)), x1 = Math.max(...boxes.map((b) => b.x + b.w)), z0 = Math.min(...boxes.map((b) => b.z)), z1 = Math.max(...boxes.map((b) => b.z + b.d))
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2
  const raw = Array.from({ length: RAYS }, (_, i) => {
    const s = Math.sin((tau * i) / RAYS), c = Math.cos((tau * i) / RAYS)
    let far = 0
    for (let r = 0; r < 2600; r += 12) {
      const x = cx + r * s, z = cz + r * c
      if (boxes.some((b) => Math.hypot(Math.max(b.x - x, 0, x - b.x - b.w), Math.max(b.z - z, 0, z - b.z - b.d)) < 70)) far = r
    }
    return far
  })
  // The highest within a few bearings, then their mean: the shore rounds the sites' corners and never cuts one.
  const high = raw.map((_, i) => Math.max(...[-4, -3, -2, -1, 0, 1, 2, 3, 4].map((k) => raw[(i + k + RAYS) % RAYS]!)))
  const reach = high.map((_, i) => {
    let sum = 0
    for (let k = -5; k <= 5; k++) sum += high[(i + k + RAYS) % RAYS]!
    const t = (tau * i) / RAYS
    return sum / 11 + 26 + 20 * Math.sin(7 * t + 1.1) + 15 * Math.cos(13 * t) + 8 * Math.sin(29 * t)
  })
  return { x: cx, z: cz, reach }
}

/** A ribbon along a line: bands from `edges[0]` to the last, each in its ink. */
function ribbon(m: Cut, line: Line, edges: readonly number[], inks: readonly string[], y: number) {
  const n = line.length
  const side = line.map((p, i) => {
    const a = line[Math.max(0, i - 1)]!, b = line[Math.min(n - 1, i + 1)]!
    const u = [p[0] - a[0], p[1] - a[1]], v = [b[0] - p[0], b[1] - p[1]]
    const norm = (d: number[]): [number, number] => { const l = Math.hypot(d[0]!, d[1]!) || 1; return [d[1]! / l, -d[0]! / l] }
    const p0 = norm(i ? u : v), p1 = norm(i < n - 1 ? v : u)
    const k = 1 / Math.max(0.3, 1 + p0[0] * p1[0] + p0[1] * p1[1])
    return [(p0[0] + p1[0]) * k, (p0[1] + p1[1]) * k] as const
  })
  for (let i = 1; i < n; i++) for (let j = 1; j < edges.length; j++) {
    const at = (k: number, e: number): V => [line[k]![0] + side[k]![0] * e, y, line[k]![1] + side[k]![1] * e]
    m.quad(inks[j - 1]!, at(i - 1, edges[j - 1]!), at(i - 1, edges[j]!), at(i, edges[j]!), at(i, edges[j - 1]!))
  }
}

/** The riders' way: worn earth between two lines of white stones, turning as a horse turns. In the site's metres. */
export function bridlePath(line: Line): AssetInstance {
  const m = new Cut(lookStock('builder'))
  const way = rounded(line, 11)
  ribbon(m, way, [-5.4, -4.4, -1.6, 1.6, 4.4, 5.4], ['#8d5a2c', '#c78b4c', '#b87a3f', '#c78b4c', '#8d5a2c'], 0.13)
  let left = 5
  for (let i = 1; i < way.length; i++) {
    const [ax, az] = way[i - 1]!, [bx, bz] = way[i]!, l = Math.hypot(bx - ax, bz - az) || 1, ux = (bx - ax) / l, uz = (bz - az) / l
    for (; left < l; left += 7.5) for (const s of [-1, 1]) m.box(paper, ax + ux * left + uz * 6.1 * s, 0.5, az + uz * left - ux * 6.1 * s, 1.1, 1, 1.1)
    left -= l
  }
  return instance(m.finish(false))
}

/** A line with its corners rounded, so a road turns as a road does. */
export function rounded(line: Line, r = 46): Line {
  const out: (readonly [number, number])[] = [line[0]!]
  for (let i = 1; i < line.length - 1; i++) {
    const p = line[i]!, a = line[i - 1]!, b = line[i + 1]!
    const la = Math.hypot(p[0] - a[0], p[1] - a[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1])
    const ka = Math.min(r, la / 2) / la, kb = Math.min(r, lb / 2) / lb
    const s = [p[0] + (a[0] - p[0]) * ka, p[1] + (a[1] - p[1]) * ka] as const, e = [p[0] + (b[0] - p[0]) * kb, p[1] + (b[1] - p[1]) * kb] as const
    for (let k = 0; k <= 5; k++) {
      const t = k / 5
      out.push([(1 - t) ** 2 * s[0] + 2 * t * (1 - t) * p[0] + t * t * e[0], (1 - t) ** 2 * s[1] + 2 * t * (1 - t) * p[1] + t * t * e[1]])
    }
  }
  out.push(line[line.length - 1]!)
  return out
}

/** The sea, the shore, the wild ground and the roads, flat: one mesh that casts nothing. */
export function islandGround(plan: IslandPlan): AssetInstance {
  const m = new Cut(lookStock('builder'))
  const { x: cx, z: cz, reach } = shoreOf(plan)
  flat(m, '#20b9cc', cx, -8, cz, 14000, 14000)
  const r = random(826)
  for (let i = 0; i < 1500; i++) {
    const a = r() * tau, k = 1 + r() * 1.5
    const d = reach[Math.floor((a / tau) * RAYS) % RAYS]! * k + 300 + r() * 500
    m.at([cx + d * Math.sin(a), -4, cz + d * Math.cos(a)], Math.PI / 4, () => {
      m.disc(i % 4 ? '#37c4d3' : '#88e9e6', 0, 0, 0, 8 + r() * 26, 3.4, 6)
      if (i % 5 === 0) m.disc('#a4efea', -12, 0, 6, 10, 1.8, 5)
    })
  }
  const at = (i: number, d: number, y: number): V => {
    const t = (tau * (i % RAYS)) / RAYS
    return [cx + d * Math.sin(t), y, cz + d * Math.cos(t)]
  }
  const bands: readonly (readonly [number, string])[] = [[-34, '#ffe3a2'], [-6, '#ffdc90'], [6, paper], [14, '#a2f4de'], [44, '#4de5cd'], [92, '#27d8d0'], [150, '#26cbd0'], [240, '#20b9cc']]
  for (let i = 0; i < RAYS; i++) {
    const wob = (k: number, b: number): number => reach[k % RAYS]! + b + (b > 30 ? 16 * Math.sin((11 * tau * (k % RAYS)) / RAYS) : 0)
    for (let j = 1; j < bands.length; j++) {
      const [b0] = bands[j - 1]!, [b1, c1] = bands[j]!
      const c0 = bands[j - 1]![1]
      const y = LOW - (b1 > 10 ? 0.6 : 0.2)
      m.wash([0, 1, 2].includes(j - 1) ? c0 : c0, [0, 1, 2].includes(j - 1) ? c0 : c1, at(i, wob(i, b0), y), at(i + 1, wob(i + 1, b0), y), at(i + 1, wob(i + 1, b1), y), at(i, wob(i, b1), y))
    }
  }
  // The land in rings out to the sand, inked by the nearest area's land and one slow noise.
  const first = m.vertexCount
  const rings = 34
  for (let j = 1; j <= rings; j++) for (let i = 0; i < RAYS; i++) {
    const d = (k: number, q: number): number => (reach[k % RAYS]! - 30) * (q / rings)
    if (j === 1) m.tri(paper, at(i, 0, LOW), at(i, d(i, 1), LOW), at(i + 1, d(i + 1, 1), LOW))
    else m.quad(paper, at(i, d(i, j), LOW), at(i + 1, d(i + 1, j), LOW), at(i + 1, d(i + 1, j - 1), LOW), at(i, d(i, j - 1), LOW))
  }
  const last = m.vertexCount
  for (const line of plan.roads) {
    ribbon(m, line, [-9.5, -7, 7, 9.5], ['#e9d9a6', '#7c8b93', '#e9d9a6'], 0.03)
    for (let i = 1; i < line.length; i++) {
      const [ax, az] = line[i - 1]!, [bx, bz] = line[i]!, l = Math.hypot(bx - ax, bz - az)
      if (l < 40) continue
      for (let s = 14; s < l - 10; s += 26) ribbon(m, [[ax + ((bx - ax) * s) / l, az + ((bz - az) * s) / l], [ax + ((bx - ax) * (s + 12)) / l, az + ((bz - az) * (s + 12)) / l]], [-0.7, 0.7], [cream], 0.06)
    }
  }
  const mesh = m.finish(false)
  const pos = mesh.geometry.getAttribute('position'), paint = mesh.geometry.getAttribute('paint')
  for (let i = first; i < last; i++) {
    const x = pos.getX(i), z = pos.getZ(i)
    const wob = 70 * Math.sin(x * 0.011 + z * 0.017) + 50 * Math.cos(x * 0.019 - z * 0.013)
    let near = plan.areas[0]!, least = Infinity
    for (const a of plan.areas) { const d = away(x + wob, z + wob * 0.6, a); if (d < least) { least = d; near = a } }
    const f = Math.cos(x * 0.0135 + z * 0.017) + 0.82 * Math.sin(x * 0.0255 - z * 0.0075) + 0.4 * Math.sin((x + z) * 0.041)
    const inks = biome[near.land].inks
    const n = parseInt((f > 1.1 ? inks[3] : f > 0.4 ? inks[2] : f < -0.7 ? inks[1] : inks[0]).slice(1), 16)
    paint.setXYZ(i, (n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255)
  }
  return instance(mesh)
}

/** Everything that stands on the wild land: its woods, rocks and palms, the lake, the town. It casts the day's shadows. */
export function islandGrowth(plan: IslandPlan): AssetInstance {
  const m = new Cut(lookStock('builder'))
  const shore = shoreOf(plan)
  const r = random(4177)
  const casts: [number, number, number][] = []
  const inside = (x: number, z: number): number => {
    const a = Math.atan2(x - shore.x, z - shore.z)
    const i = Math.floor((((a / tau) % 1) + 1) * RAYS) % RAYS
    return shore.reach[i]! - Math.hypot(x - shore.x, z - shore.z)
  }
  const lake = plan.areas.find((a) => a.id === 'lake')
  const inLake = (x: number, z: number, by = 0): boolean => !!lake && ((x - lake.x - 380) / (235 + by)) ** 2 + ((z - lake.z - 235) / (140 + by)) ** 2 < 1
  if (lake) {
    const x = lake.x + 380, z = lake.z + 235
    m.disc('#ecd592', x, 0.0, z, 252, 156, 40, 0.1); m.disc('#5fd9d2', x, 0.05, z, 235, 140, 40, 0.1); m.disc('#2cbccb', x, 0.1, z, 206, 116, 40, 0.12); m.disc('#1aa3bb', x - 20, 0.15, z + 6, 140, 74, 36, 0.14)
    for (let i = 0; i < 16; i++) m.disc('#8fe9e4', x - 150 + i * 19, 0.2, z - 50 + ((i * 37) % 100), 13, 1.8, 6)
  }
  const step = 38
  for (let z = shore.z - 1300; z < shore.z + 1300; z += step) for (let x = shore.x - 1900; x < shore.x + 1900; x += step) {
    const u = x + (r() - 0.5) * 30, v = z + (r() - 0.5) * 30, luck = r(), turn = r() * tau, kind = r()
    const room = inside(u, v)
    if (room < 18) continue
    if (Math.abs(u - plan.town.x) < 185 && Math.abs(v - plan.town.z) < 130) continue
    if (plan.areas.some((a) => a.drawn && inRect(u, v, a, 14 + (v > a.z || u > a.x ? 12 : 0)))) continue
    if (toRoad(u, v, plan.roads) < 24 || inLake(u, v, 24)) continue
    if (Object.values(SITS).some(([sx, sz]) => Math.hypot(u - sx, v - sz) < NO_TREE)) continue
    let near = plan.areas[0]!, least = Infinity
    for (const a of plan.areas) { const d = away(u, v, a); if (d < least) { least = d; near = a } }
    const b = biome[near.land]
    // Between the areas the land is wilder than in them, so each area reads as a clearing with room to build.
    const wild = least > 0 ? 0.62 : b.trees
    if (room < 90) {
      if (luck < 0.3) { m.at([u, 0, v], turn, () => palm(m, true), 0.7 + kind * 0.6); casts.push([u, v, 12]) }
      continue
    }
    if (luck > wild) continue
    const terrain: Terrain = least > 0 ? (kind < 0.62 ? 'forest' : near.land === 'plain' ? 'scrub' : near.land === 'cliff' || near.land === 'high' ? 'high' : 'grass') : b.terrain
    const s = (0.62 + kind * 0.5) * (terrain === 'scrub' ? 1.3 : 1)
    m.at([u, 0, v], turn, () => patch(m, terrain, Math.floor(kind * 40), true), s)
    casts.push([u, v, (terrain === 'scrub' ? 7 : 15) * s])
  }
  m.shadowShape((p) => {
    for (const [x, z, w] of casts) p.disc(ink, x, w * 0.8, z, w, w * 0.84, 6)
    for (let j = 0; j < 4; j++) p.box(ink, plan.town.x + 16, 7, plan.town.z + j * 51 - 77, 292, 14, 26)
  })
  return instance(m.finish())
}

/** The survey line round a site: white dashes, solid where it is ours. */
export function siteEdge(solid: boolean): AssetInstance {
  const m = new Cut(lookStock('builder'))
  const { w, d } = SITE
  const run = (ax: number, az: number, bx: number, bz: number): void => {
    const l = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / l, uz = (bz - az) / l
    for (let s = 0; s < l; s += solid ? l : 22) {
      const e = solid ? l : Math.min(l, s + 13)
      for (const [w0, c, y] of [[2.6, ink, 0.12], [1.7, paper, 0.16]] as const)
        m.quad(c, [ax + ux * s + uz * w0, y, az + uz * s - ux * w0], [ax + ux * s - uz * w0, y, az + uz * s + ux * w0], [ax + ux * e - uz * w0, y, az + uz * e + ux * w0], [ax + ux * e + uz * w0, y, az + uz * e - ux * w0])
    }
  }
  run(0, 0, w, 0); run(w, 0, w, d); run(w, d, 0, d); run(0, d, 0, 0)
  return instance(m.finish(false))
}
