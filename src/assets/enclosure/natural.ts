/**
 * home/world-enclosure, 2026-12-22: the enclosure's grown and moulded pieces (src/contract/world.ts), in the look's own kit
 * (src/assets/looks/brochure/kit.ts): one cut each, chunky facets, few inks. Runs lay one bay along +X (Pivot 'span') and end
 * on the same section, so bays of any variant join; a joint stands over a corner or an end. Rockwork reads by its broken
 * top, a hedge by its flat one, bamboo by its feathered one: three outlines against the mist at 30 m.
 */
import { arc, Cut, define, instance, PI, random, tile, type V } from '../looks/brochure/kit.ts'

const ROCK = ['#4d5358', '#6f6d6c', '#8f877b', '#b3a68e'] as const
/** Stone and leaf under an overcast sky: printed as they are, whatever lamp burns (tile.wicket). */
const CREST = ['#1d2322', '#262c2a', '#191f1f'] as const
const LEAF_CREST = ['#14201a', '#1b2a20', '#111b17'] as const
const pick = <T>(xs: readonly T[], k: number): T => xs[((k % xs.length) + xs.length) % xs.length]!

/** One moulded course after another, each set back on the one below: `depth` at a height, the same at both ends of a bay. */
function strata(m: Cut, half: number, tall: number, foot: number, seed: number, rough: number, peak: number): void {
  const r = random(9173 + seed * 77)
  const cols = 6
  const rows = [0, 0.2, 0.24, 0.5, 0.55, 0.8, 1]
  // Set back at every second row: a ledge.
  const set = [1, 0.97, 0.86, 0.84, 0.7, 0.66, 0.42]
  const inner = (i: number): number => Math.min(1, 1.6 * Math.min(i, cols - i) / (cols / 2))
  const top = Array.from({ length: cols + 1 }, (_, i) => tall + inner(i) * (r() - 0.35) * peak)
  const jut = [-1, 1].map(() => rows.map(() => Array.from({ length: cols + 1 }, (_, i) => inner(i) * (r() - 0.5) * rough)))
  const slide = rows.map(() => Array.from({ length: cols + 1 }, (_, i) => inner(i) * (r() - 0.5) * 0.35))
  const p = (side: number, j: number, i: number): V => [
    -half + (2 * half * i) / cols + slide[j]![i]!,
    rows[j]! * top[i]!,
    (side ? 1 : -1) * Math.max(0.12, foot * set[j]! + jut[side]![j]![i]!),
  ]
  m.surface = tile.outcrop
  for (const side of [0, 1])
    for (let j = 0; j + 1 < rows.length; j++)
      for (let i = 0; i < cols; i++) {
        const ledge = j === 1 || j === 3
        const col = ledge ? ROCK[3] : pick(ROCK, (j >> 1) + ((i * 7 + seed + j * 3) % 3 === 0 ? 1 : 0))
        const q: [V, V, V, V] = [p(side, j, i), p(side, j, i + 1), p(side, j + 1, i + 1), p(side, j + 1, i)]
        // Its crest stands in what light the sky has, so a wall is read as rock at 30 m, not as a hole in the mist.
        const crest = j === rows.length - 2
        m.surface = crest ? tile.wicket : tile.outcrop
        const ink = crest ? CREST[(i + seed) % 3]! : col
        if (side) m.quad(ink, ...q)
        else m.quad(ink, q[1], q[0], q[3], q[2])
      }
  const last = rows.length - 1
  for (let i = 0; i < cols; i++) m.quad(CREST[1], p(1, last, i), p(1, last, i + 1), p(0, last, i + 1), p(0, last, i))
}

/** A boulder: a leaning stack of broken rings. */
function crag(m: Cut, tall: number, wide: number, seed: number): void {
  const r = random(431 + seed * 191)
  const n = 7
  const rings = [[0, 1], [0.22, 1.03], [0.27, 0.9], [0.62, 0.8], [0.68, 0.64], [0.92, 0.46], [1, 0.3]] as const
  const lean = (r() - 0.5) * 0.5 * wide
  const twist = r() * PI
  const pts = rings.map(([h, w], j) =>
    Array.from({ length: n }, (_, i): V => {
      const [s, c] = arc(i + twist + (j > 2 ? 0.3 : 0), n)
      const k = w * wide * (0.86 + 0.28 * r())
      return [s * k + lean * h, h * tall * (j === 0 ? 1 : 0.93 + 0.12 * r()), c * k * 0.92]
    }))
  m.surface = tile.outcrop
  for (let j = 0; j + 1 < pts.length; j++)
    for (let i = 0; i < n; i++) {
      const k = (i + 1) % n
      m.quad(j === 1 || j === 3 ? ROCK[3] : pick(ROCK, (j >> 1) + ((i * 5 + seed) % 3 === 0 ? 1 : 0)), pts[j]![i]!, pts[j]![k]!, pts[j + 1]![k]!, pts[j + 1]![i]!)
    }
  m.surface = tile.wicket
  const [under, cap] = [pts.at(-2)!, pts.at(-1)!]
  for (let i = 0; i < n; i += 2) m.quad(CREST[i % 3]!, under[i]!, under[(i + 1) % n]!, cap[(i + 1) % n]!, cap[i]!)
  for (let i = 1; i < n - 1; i++) m.tri(CREST[1], cap[0]!, cap[i]!, cap[i + 1]!)
}

/** Grass and a fern at a wall's foot, folding as you brush by. */
function foot(m: Cut, x: number, z: number, seed: number): void {
  m.surface = tile.brush
  m.at([x, 0, z], 0, () => fern(m, 0.6, 0.42, 5, seed, ['#1f4f35', '#3a7a44', '#6a9a44']))
}

const rock = define('world.rock', (press, variant) => {
  const m = new Cut(press)
  strata(m, 2, 3.35, 0.86, variant, 0.42, 1.15)
  if (variant % 2 === 0) foot(m, -0.9 + variant * 0.4, 1.05, variant)
  if (variant % 3 !== 1) foot(m, 0.8 - variant * 0.3, -1.05, variant + 2)
  return instance(m.finish(false))
})

const rockJoint = define('world.rock.joint', (press, variant) => {
  const m = new Cut(press)
  crag(m, 3.5 + (variant % 3) * 0.28, 1.14, variant)
  return instance(m.finish(false))
})

const parapet = define('world.parapet', (press, variant) => {
  const m = new Cut(press)
  const r = random(77 + variant * 31)
  m.surface = tile.outcrop
  // Two courses of field stone under a worn coping, all of a height.
  for (const [y, h, n, shift] of [[0, 0.52, 4, 0], [0.5, 0.46, 5, 0.4]] as const)
    for (let i = 0; i < n; i++) {
      const w = 4 / n
      const x = -2 + (i + 0.5) * w
      const d = 0.72 + r() * 0.12
      m.at([x, y + h / 2, 0], (r() - 0.5) * 0.09, () => m.box(pick(ROCK, i + variant + Math.round(shift * 4)), 0, 0, 0, w * 0.97, h, d))
    }
  for (let i = 0; i < 3; i++) m.box(i % 2 ? '#c6b99c' : '#b3a68e', -2 + ((i + 0.5) * 4) / 3, 1.05, 0, 4 / 3 - 0.03, 0.17, 0.92)
  return instance(m.finish(false))
})

const boulder = define('world.boulder', (press, variant) => {
  const m = new Cut(press)
  crag(m, 2.25 + (variant % 2) * 0.35, 1.45, variant + 11)
  m.at([1.15, 0, 0.7], variant * 2, () => crag(m, 0.95, 0.72, variant + 4))
  return instance(m.finish(false))
})

const LEAF = ['#123f33', '#1c5a3b', '#2f7a42', '#4d9646'] as const

const hedge = define('world.hedge', (press, variant) => {
  const m = new Cut(press)
  const r = random(613 + variant * 53)
  const [cols, rows, tall, deep] = [10, 6, 2.75, 0.74]
  const inner = (i: number): number => (i === 0 || i === cols ? 0 : 1)
  const bump = [0, 1].map(() => Array.from({ length: rows + 1 }, () => Array.from({ length: cols + 1 }, (_, i) => inner(i) * (r() - 0.5) * 0.2)))
  const topY = Array.from({ length: cols + 1 }, (_, i) => tall + inner(i) * (r() - 0.5) * 0.16)
  const p = (side: number, j: number, i: number): V => {
    const y = 0.16 + ((topY[i]! - 0.16) * j) / rows
    const belly = j === 0 ? 0.82 : j === rows ? 0.9 : 1
    return [-2 + (4 * i) / cols, y, (side ? 1 : -1) * (deep * belly + bump[side]![j]![i]!)]
  }
  m.surface = tile.enamel
  for (const side of [0, 1])
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < cols; i++) {
        const col = pick(LEAF, (j === 0 ? 0 : 1) + ((i * 5 + j * 3 + variant * 2) % 7 === 0 ? 1 : (i * 3 + j * 7) % 11 === 0 && j > 0 ? -1 : 0))
        const q: [V, V, V, V] = [p(side, j, i), p(side, j, i + 1), p(side, j + 1, i + 1), p(side, j + 1, i)]
        if (side) m.quad(col, ...q)
        else m.quad(col, q[1], q[0], q[3], q[2])
      }
  m.surface = tile.wicket
  for (const s of [-1, 1]) for (let i = 0; i < cols; i++) {
    const [x0, x1] = [-2 + (4 * i) / cols, -2 + (4 * (i + 1)) / cols]
    m.quad(LEAF_CREST[(i + variant) % 3]!, [x0, topY[i]! - 0.12, s * deep * 0.94], [x1, topY[i + 1]! - 0.12, s * deep * 0.94], [x1, topY[i + 1]! + 0.03, s * deep * 0.84], [x0, topY[i]! + 0.03, s * deep * 0.84])
  }
  m.surface = tile.enamel
  for (let i = 0; i < cols; i++) m.quad(LEAF[i % 3 === variant % 3 ? 3 : 2], p(1, rows, i), p(1, rows, i + 1), p(0, rows, i + 1), p(0, rows, i))
  // Leaves laid on its faces, and sprigs on top the shears missed.
  for (let k = 0; k < 60; k++) {
    const side = k % 2 ? 1 : -1
    const [x, y, s] = [-1.9 + r() * 3.8, 0.35 + r() * 2.2, 0.05 + r() * 0.07]
    const z = side * (deep + 0.09)
    const a = r() * 6
    const p = (t: number, w: number): V => [x + Math.cos(a + t) * s * w, y + Math.sin(a + t) * s * w, z + side * 0.02 * w]
    m.tri(pick(LEAF, 1 + (k % 3)), p(0, 1.7), p(2.2, 1), p(4, 1))
  }
  for (let k = 0; k < 9; k++) {
    const [x, z, s] = [-1.85 + r() * 3.7, (r() - 0.5) * 1.1, 0.05 + r() * 0.05]
    m.tri(LEAF[2], [x - s, tall - 0.06, z], [x + s, tall - 0.06, z], [x + (r() - 0.5) * 0.2, tall + 0.1 + r() * 0.2, z])
  }
  // Its stems, seen at the foot.
  for (let i = 0; i < 5; i++) m.box('#33281f', -1.6 + i * 0.8, 0.12, 0, 0.09, 0.3, 0.12)
  return instance(m.finish(false))
})

const hedgeJoint = define('world.hedge.joint', (press) => {
  const m = new Cut(press)
  const r = random(733)
  m.lathe((i, j) => pick(LEAF, (j < 1 ? 0 : 1) + ((i * 3 + j) % 5 === 0 ? 1 : 0)), [[0.12, 0.72, 0.72], [0.7, 0.84, 0.82], [1.3, 0.8, 0.85], [1.9, 0.85, 0.81], [2.5, 0.8, 0.82], [2.9, 0.66, 0.66], [3.05, 0.3, 0.3]], 10)
  for (let k = 0; k < 54; k++) {
    const [a, y, s, turn] = [r() * 2 * PI, 0.3 + r() * 2.3, 0.05 + r() * 0.07, r() * 6]
    const [ux, uz] = [Math.sin(a), Math.cos(a)]
    const p = (t: number, w: number): V => { const [u, v] = [Math.cos(turn + t) * s * w, Math.sin(turn + t) * s * w]; return [ux * 0.875 + uz * u, y + v, uz * 0.875 - ux * u] }
    m.tri(pick(LEAF, 1 + (k % 3)), p(0, 1.7), p(2.2, 1), p(4, 1))
  }
  return instance(m.finish(false))
})

/** Long leaves out of one crown: up, over and down, each folded along its rib. */
function fern(m: Cut, wide: number, tall: number, n: number, seed: number, inks: readonly [string, string, string]): void {
  const r = random(97 + seed * 57)
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 2 * PI + r() * 0.5
    const inner = i % 3 === 0
    const [h, w] = [tall * (inner ? 1 : 0.78) * (0.88 + r() * 0.2), wide * (inner ? 0.55 : 1) * (0.86 + r() * 0.26)]
    const [s, c] = [Math.sin(a), Math.cos(a)]
    const at = (t: number, y: number, side: number): V => [s * w * t + c * side, y * h, c * w * t - s * side]
    const broad = 0.15 + r() * 0.07
    for (const side of [-1, 1]) {
      const ink = inks[(i + (side > 0 ? 1 : 0)) % 3]!
      m.tri(ink, at(0.04, 0, 0), at(0.42, 0.78, side * broad), at(0.44, 0.92, 0))
      m.quad(ink, at(0.44, 0.92, 0), at(0.42, 0.78, side * broad), at(0.8, 0.72, side * broad * 0.7), at(0.78, 0.86, 0))
      m.tri(ink, at(0.78, 0.86, 0), at(0.8, 0.72, side * broad * 0.7), at(1.05, 0.5, 0))
    }
  }
}

/** Two metres square of bed: ferns and broad leaves a person crouches in; near you they fold aside (tile.brush). */
const bed = define('world.bed', (press, variant) => {
  const m = new Cut(press)
  const r = random(211 + variant * 97)
  m.surface = tile.enamel
  m.disc('#2b2419', 0, 0.025, 0, 1.42, 1.42, 8)
  m.surface = tile.brush
  const inks = ([['#1f5a38', '#3f8a40', '#74a83c'], ['#1a4f3d', '#2f7a4c', '#5d9a48'], ['#2a5a30', '#55883a', '#93a63e'], ['#1f4f35', '#3a7a44', '#6a9a44']] as const)[variant % 4]!
  for (const [x, z, w, h, n] of [[-0.5, -0.45, 0.95, 1.2, 9], [0.55, 0.5, 1, 1.12, 9], [0.6, -0.55, 0.75, 0.95, 7], [-0.55, 0.6, 0.8, 1.02, 7]] as const)
    m.at([x + (r() - 0.5) * 0.3, 0, z + (r() - 0.5) * 0.3], r() * 6, () => fern(m, w, h, n, Math.floor(r() * 40), inks))
  // One in four in flower: a spike over the leaves.
  if (variant === 3) for (let i = 0; i < 3; i++) { const [x, z] = [(r() - 0.5) * 1.2, (r() - 0.5) * 1.2]; m.beam('#5d9a48', [x, 0, z], [x + 0.1, 1.15, z], 0.035); m.tri('#b0563a', [x + 0.02, 1.05, z], [x + 0.2, 1.1, z + 0.05], [x + 0.12, 1.4, z]) }
  return instance(m.finish(false))
})

const bamboo = define('world.bamboo', (press, variant) => {
  const m = new Cut(press)
  const r = random(1709 + variant * 61)
  const greens = ['#4a7a3a', '#6c9440', '#8aa84a'] as const
  const leaves = ['#1d5a3a', '#35803f', '#65a043'] as const
  m.surface = tile.enamel
  for (let k = 0; k < 9; k++) {
    const x = (((k % 3) - 1) * 0.68) + (r() - 0.5) * 0.4
    const z = ((Math.floor(k / 3) - 1) * 0.68) + (r() - 0.5) * 0.4
    const h = 4.3 + r() * 1.9
    const lean: V = [x + (r() - 0.5) * 0.7, h, z + (r() - 0.5) * 0.7]
    const at = (t: number): V => [x + (lean[0] - x) * t * t, h * t, z + (lean[2] - z) * t * t]
    for (let j = 0; j < 4; j++) m.beam(greens[(j + k) % 3]!, at(j / 4), at((j + 0.96) / 4), 0.09 - j * 0.012)
    // Leaves hang in hands of three from the joints, thick to the ground.
    for (let j = 0; j < 8; j++) {
      const t = 0.08 + (j / 8) * 0.92
      const [cx, cy, cz] = at(t)
      const a = r() * 2 * PI
      const reach = 0.5 + r() * 0.45
      for (const d of [-0.5, 0, 0.5]) {
        const [s, c] = [Math.sin(a + d), Math.cos(a + d)]
        const tip: V = [cx + s * reach, cy - 0.26 - r() * 0.24, cz + c * reach]
        const w = 0.085
        m.tri(leaves[(j + k) % 3]!, [cx + c * w, cy + 0.05, cz - s * w], [cx - c * w, cy + 0.05, cz + s * w], tip)
      }
    }
  }
  return instance(m.finish(false))
})

const log = define('world.log', (press, variant) => {
  const m = new Cut(press)
  m.surface = tile.enamel
  const bark = ['#4a382b', '#5d4737', '#6f573f'] as const
  m.at([0, 0.46, 0], 0, () => {
    m.at([0, 0, 0], PI / 2, () => {
      const n = 8
      const ring = (z: number, w: number): V[] => Array.from({ length: n }, (_, i) => { const [s, c] = arc(i, n); return [s * w, c * w * 0.95, z] })
      const sections = [ring(-2.15, 0.36), ring(-1.2, 0.46), ring(0.3, 0.43), ring(1.5, 0.4), ring(2.1, 0.32)]
      for (let j = 0; j + 1 < sections.length; j++) for (let i = 0; i < n; i++) m.quad(bark[(i + j + variant) % 3]!, sections[j]![i]!, sections[j + 1]![i]!, sections[j + 1]![(i + 1) % n]!, sections[j]![(i + 1) % n]!)
      for (const s of [sections[0]!, sections.at(-1)!]) for (let i = 1; i < n - 1; i++) m.tri('#b08f63', s[0]!, s[i]!, s[i + 1]!)
    })
    m.beam('#5d4737', [0.9, 0.2, 0], [1.35, 0.95, 0.35], 0.16)
    m.beam('#4a382b', [-0.6, 0.1, 0.1], [-0.95, 0.62, -0.55], 0.13)
  })
  m.surface = tile.brush
  m.at([-1.4, 0, 0.7], 0, () => fern(m, 0.7, 0.5, 6, 2, ['#1f5a38', '#3f8a40', '#74a83c']))
  m.at([1.1, 0, -0.75], 0, () => fern(m, 0.75, 0.55, 6, 4, ['#1a4f3d', '#2f7a4c', '#5d9a48']))
  return instance(m.finish(false))
})

/** Four metres square laid over the site's ground: 0 the public side's flags, 1 the yards' concrete, 2 beaten earth, 3 a broken front's glass. */
const ground = define('world.ground', (press, variant) => {
  const m = new Cut(press)
  const sheet = (col: string, y: number): void => {
    // Squares of a metre: a large flat under the eye draws over what stands on it.
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) m.quad(col, [i - 2, y, j - 1], [i - 1, y, j - 1], [i - 1, y, j - 2], [i - 2, y, j - 2])
  }
  if (variant === 0) {
    m.surface = tile.walk
    sheet('#d8cba8', 0.02)
  } else if (variant === 1) {
    m.surface = tile.enamel
    sheet('#8c938c', 0.018)
    m.surface = tile.leaflet
    for (const [x, z, w, d] of [[-2, 0, 0.05, 4], [0, -2, 4, 0.05]] as const) m.quad('#3a413f', [x - w / 2, 0.026, z + d / 2], [x + w / 2, 0.026, z + d / 2], [x + w / 2, 0.026, z - d / 2], [x - w / 2, 0.026, z - d / 2])
  } else if (variant === 2) {
    m.surface = tile.enamel
    sheet('#6a563e', 0.016)
  } else {
    const r = random(83)
    m.surface = tile.leaflet
    for (let k = 0; k < 70; k++) {
      const [x, z, a, s] = [(r() - 0.5) * 4, (r() - 0.5) * 4, r() * 6, 0.05 + r() * 0.16]
      const p = (b: number, w: number): V => [x + Math.sin(a + b) * s * w, 0.035 + r() * 0.05, z + Math.cos(a + b) * s * w]
      m.tri(k % 3 ? '#b9d6d2' : '#e8f4ee', p(0, 1.6), p(2.1, 1), p(4.2, 1))
    }
  }
  return instance(m.finish(false))
})

/** What the night left: dark on the ground, seen only near. */
const trace = define('world.trace', (press, variant) => {
  const m = new Cut(press)
  const r = random(307 + variant * 71)
  const y = (k: number): number => 0.034 + k * 0.0006
  if (variant === 2) {
    // Three toes and a heel, left and right, a metre and a half apart.
    m.surface = tile.enamel
    for (let i = 0; i < 4; i++) {
      const [x, z] = [i % 2 ? 0.26 : -0.22, -1.7 + i * 1.12]
      m.disc('#171310', x, y(i), z, 0.09, 0.11, 6)
      for (const t of [-0.5, 0, 0.5]) m.tri('#171310', [x + Math.cos(t) * 0.05 - 0.02, y(i), z + 0.02], [x + 0.05 + t * 0.06, y(i), z + 0.02], [x + t * 0.3, y(i), z + 0.36 - Math.abs(t) * 0.14])
    }
    return instance(m.finish(false))
  }
  m.surface = tile.enamel
  const inks = ['#3d0a0c', '#2c0709', '#4a0d0e'] as const
  if (variant === 0) {
    for (let k = 0; k < 5; k++) {
      const x = -0.42 + k * 0.2 + (r() - 0.5) * 0.08
      let [z, w] = [-2 + r() * 0.5, 0.07 + r() * 0.09]
      while (z < 1.7 + r() * 0.4) {
        const len = 0.35 + r() * 0.5
        const drift = (r() - 0.5) * 0.12
        m.quad(inks[k % 3]!, [x - w, y(k), z + len], [x + w * 0.8, y(k), z + len], [x + w + drift, y(k), z], [x - w + drift, y(k), z])
        z += len * (r() < 0.2 ? 1.5 : 1)
        w = 0.05 + r() * 0.1
      }
    }
    m.disc(inks[1], -0.05, y(6), -1.9, 0.55, 0.42, 9, 0.35)
  } else {
    m.disc(inks[1], 0, y(0), 0, 0.95, 0.7, 13, 0.3)
    m.disc(inks[2], 0.1, y(1), -0.05, 0.66, 0.46, 11, 0.35)
    for (let i = 0; i < 9; i++) m.disc(inks[i % 3]!, (r() - 0.5) * 2, y(2), (r() - 0.5) * 2.4, 0.05 + r() * 0.09, 0.05 + r() * 0.07, 5)
  }
  return instance(m.finish(false))
})

/** Rain lying where the paving sinks: still water, with the lamps in it (tile.pond). */
const puddle = define('world.puddle', (press, variant) => {
  const m = new Cut(press)
  const r = random(521 + variant * 83)
  m.surface = tile.pond
  const n = 14
  const [w, d] = [[2, 1.2], [1.4, 1], [1.7, 0.7]][variant % 3] as [number, number]
  const rim = Array.from({ length: n }, (_, i): V => { const [s, c] = arc(i, n); const k = 0.74 + r() * 0.42; return [s * w * k, 0.03, c * d * k] })
  for (let i = 0; i < n; i++) m.tri('#0c2226', [0, 0.03, 0], rim[i]!, rim[(i + 1) % n]!)
  m.disc('#0c2226', w * 0.95, 0.029, d * 0.7, 0.42, 0.26, 8, 0.2)
  return instance(m.finish(false))
})

export const natural = [trace, puddle, rock, rockJoint, parapet, boulder, hedge, hedgeJoint, bed, bamboo, log, ground]
