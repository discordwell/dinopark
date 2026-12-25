/**
 * The pieces that stand on the land (src/game/scene/land.ts draws each at its place and turn): hedges, the keepers' slip, the
 * feed chute and the feed on its rail, and the rib arch, all home/world-enclosure's, cut to the land's lengths; the stores'
 * crates, cut stone, a wall fallen in; and each zone's one tall thing (LandZone.character), which is what a player knows the
 * zone by against the mist. In the look's stock, a few hundred triangles each at most.
 */
import { Cut, HOLDS, random, tile, type V } from '../../assets/looks/brochure/index.ts'
import type { LandCharacter } from '../../contract/land.ts'
import type { coursesOf } from '../../core/land/bodies.ts'

const { PI, sin, cos, round, max } = Math
const pick = <T>(xs: readonly T[], k: number): T => xs[((k % xs.length) + xs.length) % xs.length]!
const TIMBER = ['#5c4b39', '#6b5842', '#7a664c', '#4f4132'] as const
const STONE = ['#9c8f7a', '#8a7e6b', '#a89a83', '#94876f'] as const
const YELLOW = '#c9952f'
/** Stone, leaf and iron against the sky: printed as they are, whatever lamp burns (tile.wicket). */
const SKY = { leaf: ['#14201a', '#1b2a20', '#111b17'], stone: ['#1d2322', '#262c2a', '#191f1f'], iron: ['#20282a', '#29322f', '#1a2122'], bone: ['#4a4a40', '#53523f', '#434439'] } as const
const LEAF = ['#123f33', '#1c5a3b', '#2f7a42', '#4d9646'] as const

/** A clipped hedge along X, `long` metres of it, `half` deep to each side, its ends rounded off. */
export function hedge(m: Cut, long: number, half: number, tall: number, seed: number): void {
  const r = random(613 + seed * 53)
  const cols = max(4, round(long / 0.62))
  const rows = 3
  const bump = [0, 1].map(() => Array.from({ length: rows + 1 }, () => Array.from({ length: cols + 1 }, () => (r() - 0.5) * 0.2)))
  const top = Array.from({ length: cols + 1 }, () => tall + (r() - 0.5) * 0.18)
  const thick = (i: number): number => half * (i === 0 || i === cols ? 0.62 : 1)
  const p = (side: number, j: number, i: number): V => [-long / 2 + (long * i) / cols, 0.12 + ((top[i]! - 0.12) * j) / rows, (side ? 1 : -1) * (thick(i) * (j === 0 ? 0.84 : j === rows ? 0.88 : 1) + bump[side]![j]![i]!)]
  m.surface = tile.leafage
  for (const side of [0, 1]) for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const ink = pick(LEAF, (j === 0 ? 0 : 1) + ((i * 5 + j * 3 + seed * 2) % 7 === 0 ? 1 : (i * 3 + j * 7) % 11 === 0 && j > 0 ? -1 : 0))
    const q: [V, V, V, V] = [p(side, j, i), p(side, j, i + 1), p(side, j + 1, i + 1), p(side, j + 1, i)]
    if (side) m.quad(ink, ...q)
    else m.quad(ink, q[1], q[0], q[3], q[2])
  }
  for (const i of [0, cols]) for (let j = 0; j < rows; j++) {
    const q: [V, V, V, V] = [p(0, j, i), p(1, j, i), p(1, j + 1, i), p(0, j + 1, i)]
    if (i === 0) m.quad(LEAF[1], ...q)
    else m.quad(LEAF[1], q[1], q[0], q[3], q[2])
  }
  for (let i = 0; i < cols; i++) m.quad(LEAF[i % 3 === 0 ? 3 : 2], p(1, rows, i), p(1, rows, i + 1), p(0, rows, i + 1), p(0, rows, i))
  // Its top edge stands in what light the sky has, so it is a hedge at 25 m and not a hole.
  m.surface = tile.wicket
  for (const s of [-1, 1]) for (let i = 0; i < cols; i++) {
    const [x0, x1] = [-long / 2 + (long * i) / cols, -long / 2 + (long * (i + 1)) / cols]
    m.quad(pick(SKY.leaf, i + seed), [x0, top[i]! - 0.12, s * thick(i) * 0.95], [x1, top[i + 1]! - 0.12, s * thick(i + 1) * 0.95], [x1, top[i + 1]! + 0.03, s * thick(i + 1) * 0.84], [x0, top[i]! + 0.03, s * thick(i) * 0.84])
  }
  // Leaves laid on its faces, and sprigs the shears missed.
  m.surface = tile.enamel
  for (let k = 0; k < cols * 3; k++) {
    const side = k % 2 ? 1 : -1
    const [x, y, s] = [(r() - 0.5) * (long - 0.4), 0.3 + r() * (tall - 0.5), 0.06 + r() * 0.08]
    const z = side * (half + 0.1)
    const a = r() * 6
    const q = (t: number, w: number): V => [x + cos(a + t) * s * w, y + sin(a + t) * s * w, z + side * 0.02 * w]
    m.tri(pick(LEAF, 1 + (k % 3)), q(0, 1.7), q(2.2, 1), q(4, 1))
  }
  for (let k = 0; k < cols; k += 2) {
    const [x, z, s] = [-long / 2 + ((k + 0.5) * long) / cols, (r() - 0.5) * half, 0.06 + r() * 0.05]
    m.tri(LEAF[2], [x - s, tall - 0.06, z], [x + s, tall - 0.06, z], [x + (r() - 0.5) * 0.2, tall + 0.1 + r() * 0.24, z])
  }
}

/** The keepers' slip along X: steel posts a person goes between, a rail over them, a worn sill. */
export function slip(m: Cut, long: number, every: number, tall: number): void {
  const n = round(long / every)
  m.surface = tile.enamel
  m.box('#7f857e', 0, 0.03, 0, long, 0.07, 0.8)
  m.surface = tile.wicket
  for (let i = 0; i <= n; i++) {
    const x = -long / 2 + (long * i) / n
    m.post('#8d9a94', x, tall / 2, 0, 0.09, tall, 0.09, 6)
    for (const y of [0.9, 1.5]) m.post(YELLOW, x, y, 0, 0.1, 0.2, 0.1, 6)
  }
  m.box('#5c6b69', 0, tall + 0.05, 0, long, 0.12, 0.18)
}

/** The feed chute: a steel hopper's mouth in the wall or the fence, a rubber flap hanging in it, FEED over it. */
export function chute(m: Cut, w: number): void {
  const h = w / 2
  m.surface = tile.armour
  for (const s of [-1, 1]) m.box('#5b6e6c', s * (h + 0.07), 0.62, 0, 0.15, 1.24, 0.6)
  m.box('#5b6e6c', 0, 1.27, 0, 2 * h + 0.3, 0.16, 0.6)
  m.box('#7f8f8b', 0, 1.75, 0, 2 * h + 0.5, 0.8, 0.34)
  m.box('#6b7b78', 0, 2.4, 0, 2 * h + 0.34, 0.55, 0.16)
  m.surface = tile.enamel
  m.box('#7a817c', 0, 0.03, 0, 2 * h, 0.06, 1.5)
  for (let i = 0; i < 5; i++) for (const z of [-0.2, 0.2]) m.at([-h * 0.8 + (i * h * 1.6) / 4, 1.18, z], 0, () => m.panel('#171d1e', 0, -0.36 + (i % 2) * 0.05, 0, h * 0.36, 0.72), 1, (i - 2) * 0.04)
  // Blood where a man was dragged through.
  for (const z of [-0.8, 0.75]) m.disc('#4a1512', 0.12, 0.075, z, 0.42, 0.6, 7)
}

/** The hunters' feed on its rail along X: split carcasses on hooks, a hand off the ground. */
export function feed(m: Cut, long: number, tall: number, seed: number): void {
  const r = random(211 + seed)
  m.surface = tile.enamel
  const e = long / 2
  for (const s of [-1, 1]) {
    m.box('#3a4442', s * e, tall / 2, 0, 0.16, tall, 0.16)
    m.beam('#3a4442', [s * e, 0.06, -0.6], [s * e, 0.06, 0.6], 0.12)
    m.beam('#3a4442', [s * e, tall * 0.68, 0], [s * (e - 0.7), tall - 0.06, 0], 0.09)
  }
  m.surface = tile.wicket
  m.box('#2a3331', 0, tall - 0.03, 0, long, 0.13, 0.13)
  m.surface = tile.enamel
  const flesh = ['#5a1f1b', '#6e2a22', '#481815'] as const
  const fat = ['#a08468', '#8d735b'] as const
  const n = round(long / 1.5)
  for (let k = 0; k < n; k++) {
    const x = -e + 0.9 + (k * (long - 1.8)) / max(1, n - 1)
    // One in four has been taken down; its hook swings empty.
    if (r() > 0.74) {
      m.beam('#8f9d97', [x, tall - 0.1, 0], [x + 0.05, tall - 0.6, 0.04], 0.04)
      continue
    }
    m.at([x, tall - 2.76, (r() - 0.5) * 0.1], (r() - 0.5) * 0.9, () => {
      m.beam('#8f9d97', [0, 2.7, 0], [0, 2.42, 0], 0.04)
      const rows: [number, number, number][] = [[2.44, 0.09, 0.08], [2.1, 0.24, 0.17], [1.7, 0.2, 0.14], [1.3, 0.3, 0.17], [0.85, 0.29, 0.15], [0.5, 0.17, 0.12], [0.36, 0.07, 0.06]]
      m.lathe((i, j) => (i > 2 && i < 5 ? fat[j % 2]! : flesh[(i + j) % 3]!), rows, 7)
      for (let i = 0; i < 5; i++) m.box('#b39a7c', 0, 0.78 + i * 0.13, 0.165, 0.4 - Math.abs(i - 2) * 0.05, 0.035, 0.03)
    })
  }
}

/** The stores' boxes along X, one on another, stencilled, a sheet over the end one. */
export function crates(m: Cut, half: number, radius: number, top: number, seed: number, { first, boxes: n, gap }: Pick<ReturnType<typeof coursesOf>, 'first' | 'boxes' | 'gap'>): void {
  const r = random(331 + seed)
  m.surface = tile.enamel
  const box = (x: number, y: number, w: number, h: number, turn: number, ink: number): void => m.at([x, y, (r() - 0.5) * 0.12], turn, () => {
    const d = radius * 1.75
    m.box(TIMBER[ink % 4]!, 0, h / 2, 0, w, h - 0.03, d)
    for (const s of [-1, 1]) {
      for (const v of [0.08, h - 0.1]) m.box(TIMBER[(ink + 2) % 4]!, 0, v, (s * d) / 2, w + 0.04, 0.13, 0.06)
      m.box(TIMBER[(ink + 1) % 4]!, (s * w) / 2, h / 2, 0, 0.07, h, d + 0.04)
    }
  })
  const w = (2 * (half + radius * 0.85)) / n
  for (let i = 0; i < n; i++) box(-half - radius * 0.85 + (i + 0.5) * w, 0, w - 0.06, first, (r() - 0.5) * 0.06, i + seed)
  if (first < top) for (let i = 0; i < n; i++) if (i !== gap) box(-half - radius * 0.85 + (i + 0.5) * w, first, w - 0.14, top - first, (r() - 0.5) * 0.16, i + seed + 1)
}

/** Cut stone stacked along X: courses of slab on bearers, no two flush, their edges pale. */
export function slabs(m: Cut, half: number, radius: number, top: number, seed: number): void {
  const r = random(887 + seed)
  m.surface = tile.outcrop
  const n = max(2, round(top / 0.42))
  const h = top / n
  for (let k = 0; k < n; k++) {
    const long = 2 * (half + radius * 0.8) * (0.86 + 0.16 * r())
    m.at([(r() - 0.5) * 0.22, k * h, (r() - 0.5) * 0.12], (r() - 0.5) * 0.07, () => {
      m.box(STONE[Math.floor(r() * 4)]!, 0, h * 0.55, 0, long, h * 0.74, radius * 1.7)
      m.box('#c9bda2', 0, h * 0.93, 0, long + 0.04, 0.05, radius * 1.74)
      for (const x of [-0.6, 0.6]) m.box('#4a3d2e', x * half, h * 0.1, 0, 0.16, h * 0.18, radius * 1.5)
    })
  }
}

/** A wall fallen into its pen: its courses lying down the slope they made, and earth between. The head at the origin, down along +Z. */
export function rubble(m: Cut, half: number, long: number, drop: number, seed: number): void {
  const r = random(41 + seed)
  m.surface = tile.outcrop
  for (let k = 0; k < 26; k++) {
    const t = r()
    const x = (r() - 0.5) * 2 * half * (0.8 + 0.5 * t)
    const s = 0.35 + 0.5 * r()
    m.at([x, -drop * t + 0.05, t * long], r() * 3, () => m.box(STONE[Math.floor(r() * 4)]!, 0, s * 0.22, 0, s * 1.5, s * 0.7, s), 1, (r() - 0.5) * 0.7, (r() - 0.5) * 0.7)
  }
  // The wall's broken ends still stand either side.
  for (const s of [-1, 1]) for (let j = 0; j < 4; j++) m.box(STONE[(j + seed) % 4]!, s * (half + 0.25 + 0.12 * j), -drop + 0.3 + j * 0.55, 0.05, 0.9 - 0.16 * j, 0.52, 0.55)
}


// ---------------------------------------------------------------- each zone's one tall thing

export function mark(m: Cut, of: LandCharacter, seed: number): void {
  if (of === 'garden') return ribs(m)
  if (of === 'wood') return deadTree(m, seed)
  if (of === 'quarry') return pillar(m, seed)
  if (of === 'works') return hopper(m)
  if (of === 'water') return pump(m)
  return digger(m)
}

/** Three pairs of ribs over the ground, as a park plants them for a gate. */
function ribs(m: Cut): void {
  for (const [k, z] of [-1.7, 0, 1.7].entries()) for (const s of [-1, 1]) {
    const p = (t: number): V => [s * (3.4 * cos(t * 1.32) ** 0.8), 0.1 + 6.4 * sin(t * 1.57) - k * 0.2, z + 0.5 * t]
    m.surface = tile.wicket
    for (let j = 0; j < 7; j++) {
      const w = 0.36 - j * 0.035
      m.beam(SKY.bone[(j + k) % 3]!, p(j / 7), p((j + 1.05) / 7), w, w * 0.7)
    }
    m.surface = tile.outcrop
    m.box('#7d776c', s * 3.4, 0.22, z, 0.8, 0.5, 0.8)
  }
  m.surface = tile.wicket
  m.beam(SKY.bone[1], [0, 6.35, -2.1], [0, 5.9, 2.7], 0.34, 0.26)
}

/** A tree killed standing: a split trunk and bare arms, higher than anything green. */
function deadTree(m: Cut, seed: number): void {
  const r = random(97 + seed)
  m.surface = tile.wicket
  const limb = (from: V, dir: V, long: number, w: number, deep: number): void => {
    const to: V = [from[0] + dir[0] * long, from[1] + dir[1] * long, from[2] + dir[2] * long]
    m.beam(pick(SKY.leaf, deep + seed), from, to, w)
    if (deep === 0) return
    for (let k = 0; k < (deep > 2 ? 3 : 2); k++) {
      const a = r() * 2 * PI
      const up = 0.35 + 0.5 * r()
      const out = Math.sqrt(1 - up * up)
      const at = 0.62 + 0.34 * r()
      limb([from[0] + dir[0] * long * at, from[1] + dir[1] * long * at, from[2] + dir[2] * long * at], [cos(a) * out, up, sin(a) * out], long * (0.52 + 0.2 * r()), w * 0.58, deep - 1)
    }
  }
  limb([0, -0.3, 0], [0.09, 0.99, -0.05], 5.4, 0.85, 3)
  m.surface = tile.outcrop
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * 2 * PI + r()
    m.beam(TIMBER[i % 4]!, [cos(a) * 0.2, 0.9, sin(a) * 0.2], [cos(a) * 1.7, -0.15, sin(a) * 1.7], 0.42)
  }
}

/** What the quarry left standing: a leaning stack of beds with a cap wider than its neck. */
function pillar(m: Cut, seed: number): void {
  const r = random(23 + seed)
  const beds: readonly (readonly [number, number, number])[] = [[0, 2.1, 1.5], [1.4, 1.8, 1.3], [2.6, 1.45, 1.2], [3.7, 1.15, 1.3], [4.9, 1.35, 0.9], [5.7, 1.95, 1.1]]
  for (const [i, [y, w, h]] of beds.entries()) {
    const sides = 6
    const turn = r() * 6
    const ring = (v: number, k: number): V[] => Array.from({ length: sides }, (_, j) => {
      const a = turn + (j / sides) * 2 * PI
      return [0.11 * v + cos(a) * w * k * (0.9 + 0.2 * ((j * 7 + i) % 3) / 2), v, sin(a) * w * k]
    })
    const [under, lip, top] = [ring(y, 0.95), ring(y + h * 0.75, 1.04), ring(y + h, 0.92)]
    m.surface = i > 2 ? tile.wicket : tile.outcrop + HOLDS
    for (let j = 0; j < sides; j++) {
      const k = (j + 1) % sides
      m.quad(i > 2 ? pick(SKY.stone, i + j) : STONE[(i + j) % 4]!, under[k]!, under[j]!, lip[j]!, lip[k]!)
      m.quad(i > 2 ? SKY.stone[1] : '#c9bda2', lip[k]!, lip[j]!, top[j]!, top[k]!)
    }
    for (let j = 1; j < sides - 1; j++) m.tri(i > 2 ? SKY.stone[1] : '#5f7a45', top[0]!, top[j + 1]!, top[j]!)
  }
}

/** The feed hopper: a banded bin with a cone for a foot on four legs, its ladder, its spout. */
function hopper(m: Cut): void {
  m.surface = tile.wicket
  m.post(SKY.iron[0], 0, 5.9, 0, 1.55, 3.2, 1.55, 10)
  for (const y of [4.5, 5.6, 6.7]) m.post(SKY.iron[1], 0, y, 0, 1.6, 0.14, 1.6, 10)
  m.post(SKY.iron[2], 0, 3.75, 0, 0.42, 1.2, 1.5, 10)
  m.post(SKY.iron[1], 0, 7.85, 0, 1.6, 0.75, 0.25, 10)
  m.surface = tile.enamel + HOLDS
  for (const x of [-1.25, 1.25]) for (const z of [-1.25, 1.25]) m.beam('#4a5654', [x * 1.15, 0, z * 1.15], [x, 4.5, z], 0.17)
  for (const s of [-1, 1]) {
    m.beam('#4a5654', [s * 1.4, 0.8, -1.4], [s * 1.3, 3.4, 1.3], 0.08)
    m.beam('#4a5654', [-1.4, 0.8, s * 1.4], [1.3, 3.4, s * 1.3], 0.08)
  }
  m.beam('#8a5a2c', [0, 3.2, 0], [0, 1.7, 0.3], 0.42)
  for (const x of [-0.24, 0.24]) m.beam('#c9b98f', [x, 0, 1.75], [x, 7.4, 1.62], 0.06)
  for (let y = 0.4; y < 7.4; y += 0.5) m.box('#c9b98f', 0, y, 1.74 - y * 0.016, 0.48, 0.05, 0.05)
}

/** A wind pump on a lattice: its wheel of blades stopped, two of them gone, its tail out. */
function pump(m: Cut): void {
  m.surface = tile.enamel + HOLDS
  const at = (x: number, z: number, y: number): V => [x * (1.35 - y * 0.145), y, z * (1.35 - y * 0.145)]
  const legs = [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const
  for (const [i, [x, z]] of legs.entries()) {
    const [u, v] = legs[(i + 1) % 4]!
    m.surface = tile.enamel + HOLDS
    m.beam('#4a5654', at(x, z, 0), at(x, z, 4), 0.13)
    m.surface = tile.wicket
    m.beam(SKY.iron[1], at(x, z, 4), at(x, z, 7.6), 0.12)
    for (const y of [0.2, 2, 3.8, 5.6]) {
      m.surface = y < 3.5 ? tile.enamel + HOLDS : tile.wicket
      m.beam(y < 3.5 ? '#4a5654' : SKY.iron[0], at(x, z, y), at(u, v, y + 1.7), 0.06)
      m.beam(y < 3.5 ? '#4a5654' : SKY.iron[0], at(x, z, y + 1.7), at(u, v, y + 1.7), 0.07)
    }
  }
  m.surface = tile.wicket
  for (let i = 0; i < 14; i++) {
    if (i === 3 || i === 9) continue
    const a = (i / 14) * 2 * PI + 0.2
    const [s, c] = [sin(a), cos(a)]
    m.quad(pick(SKY.iron, i), [s * 0.4 - c * 0.09, 7.7 + c * 0.4 + s * 0.09, 0.62], [s * 0.4 + c * 0.09, 7.7 + c * 0.4 - s * 0.09, 0.7], [s * 1.75 + c * 0.26, 7.7 + c * 1.75 - s * 0.26, 0.78], [s * 1.75 - c * 0.26, 7.7 + c * 1.75 + s * 0.26, 0.56])
  }
  m.beam(SKY.iron[2], [0, 7.7, 0.7], [0, 7.75, -1.9], 0.1)
  m.quad(SKY.iron[1], [0, 7.3, -1.7], [0, 7.4, -2.9], [0, 8.4, -2.9], [0, 8.1, -1.7])
  m.quad(SKY.iron[1], [0, 8.1, -1.7], [0, 8.4, -2.9], [0, 7.4, -2.9], [0, 7.3, -1.7])
  // Its trough, brim full.
  m.surface = tile.outcrop
  m.box('#8a7e6b', 0, 0.3, 1.9, 2.6, 0.6, 1)
  m.surface = tile.pond
  m.quad('#0c2226', [-1.15, 0.61, 2.28], [1.15, 0.61, 2.28], [1.15, 0.61, 1.52], [-1.15, 0.61, 1.52])
}

/** A digger where its driver left it: tracks, cab, the arm up over its heap and the bucket hanging. */
function digger(m: Cut): void {
  m.surface = tile.enamel + HOLDS
  for (const s of [-1, 1]) {
    m.box('#2b2b28', s * 0.95, 0.42, 0, 0.55, 0.8, 3.1)
    m.box('#4a4740', s * 0.95, 0.44, 0, 0.6, 0.34, 2.4)
  }
  m.box('#b9862c', 0, 1.35, -0.35, 2.1, 0.95, 2.4)
  m.box('#8a6420', 0, 1.5, -1.45, 2, 1.1, 0.5)
  m.box('#b9862c', -0.55, 2.35, 0.1, 0.95, 1.25, 1.25)
  m.surface = tile.wicket
  m.panel('#1a2122', -0.55, 2.45, 0.735, 0.74, 0.8)
  m.beam(SKY.iron[1], [0.35, 1.7, 0.6], [0.45, 5.7, 2.1], 0.42)
  m.beam(SKY.iron[1], [0.45, 5.7, 2.1], [0.5, 7.2, 3.9], 0.36)
  m.beam(SKY.iron[0], [0.5, 7.2, 3.9], [0.5, 4.3, 5], 0.3)
  m.beam(SKY.iron[2], [0.2, 2.6, 0.9], [0.3, 5.2, 2.5], 0.14)
  m.surface = tile.enamel + HOLDS
  m.box('#5a5148', 0.5, 3.85, 5, 1.05, 0.8, 0.85)
  for (let i = 0; i < 4; i++) m.box('#c9bda2', 0.12 + i * 0.25, 3.36, 5.35, 0.1, 0.26, 0.12)
}
