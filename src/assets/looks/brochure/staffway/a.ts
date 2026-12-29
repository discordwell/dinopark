/**
 * "Grown over": the tunnel lies a hand under the grass. What one sees of it is a low even back in the lawn between two lines of pale stone, a grating of
 * iron and glass in it every eight metres, lit from below in the evening, and at its two ends pale stone with a brass wheel: an arch the cart goes in at, a ship's door in the pen.
 */
import { PI, cream, gold, ink, lemon, orange, paper, tile, type Cut, type V } from '../ink.ts'
import { flat } from '../terrain.ts'
import { steel, tyre, zinc } from '../works.ts'
import type { Door, Lit, Mouth, Run, Staffway } from './seam.ts'

const STONE = { face: '#efe2c4', shade: '#d9c8a2', joint: '#c9b68e', dark: '#17323b', deep: '#0d2029' } as const
const GLASS = '#a9efe4'
/** Half the width of the back at its foot, of its stone lip, and of its grass; how high the lip is, and the grass. */
const BACK = { foot: 3.7, lip: 2.85, top: 2.5, stone: 0.24, grass: 0.38 } as const
/** Metres from one grating to the next, the same across every edge; half of one, across the way and along it. */
const GRATE = { every: 8, across: 1.95, along: 1.4 } as const

/** A place `x` to the right of the way's middle, `t` along it. */
type On = (x: number, t: number, y: number) => V
const straight = (from: number, to: number): On => (x, t, y) => [x, y, from + (to - from) * t]
/** From the middle of the -z side round to that of the +x one. */
const bend: On = (x, t, y) => { const a = (PI * t) / 2; return [12 - (12 - x) * Math.cos(a), y, -12 + (12 - x) * Math.sin(a)] }

function back(m: Cut, on: On, pieces = 1): void {
  for (let i = 0; i < pieces; i++) {
    const [a, b] = [i / pieces, (i + 1) / pieces]
    const strip = (ink: string, surface: number, x0: number, y0: number, x1: number, y1: number): void => { m.surface = surface; m.quad(ink, on(x0, b, y0), on(x1, b, y1), on(x1, a, y1), on(x0, a, y0)) }
    strip('#ffffff', tile.summit, -BACK.top, BACK.grass, BACK.top, BACK.grass)
    for (const s of [-1, 1]) {
      strip('#ffffff', tile.slope, s * BACK.top, BACK.grass, s * BACK.lip, BACK.stone)
      strip(paper, tile.enamel, s * BACK.lip, BACK.stone, s * BACK.foot, BACK.stone)
      strip(STONE.joint, tile.enamel, s * BACK.foot, BACK.stone, s * BACK.foot, 0)
    }
  }
  m.surface = tile.enamel
}
/** The middle of a square where the way does not simply run through: stone on the sides nothing joins it on. */
function hub(m: Cut, joins: number): void {
  m.surface = tile.summit
  flat(m, '#ffffff', 0, BACK.grass, 0, 2 * BACK.lip, 2 * BACK.lip)
  m.surface = tile.enamel
  for (let i = 0; i < 4; i++) if (!(joins & (1 << i))) m.at([0, 0, 0], (-i * PI) / 2, () => {
    flat(m, STONE.face, 0, BACK.stone + 0.15, -(BACK.lip + BACK.foot) / 2, 2 * BACK.foot, BACK.foot - BACK.lip)
    m.quad(STONE.joint, [BACK.foot, 0, -BACK.foot], [-BACK.foot, 0, -BACK.foot], [-BACK.foot, BACK.grass, -BACK.foot], [BACK.foot, BACK.grass, -BACK.foot])
  })
}
/** A frame of pale stone, iron bars, and the light of the way below behind them. */
function grate(m: Cut, at: V, yaw: number): void {
  const { across: w, along: d } = GRATE, y = BACK.grass
  m.at(at, yaw, () => {
    m.box(paper, 0, y + 0.04, 0, 2 * w + 0.7, 0.16, 2 * d + 0.7, false)
    flat(m, STONE.dark, 0, y + 0.14, 0, 2 * w, 2 * d)
    m.surface = tile.evening
    for (const i of [-1, 0, 1]) for (const j of [-1, 1]) flat(m, GLASS, i * w * 0.66, y + 0.17, j * d * 0.49, w * 0.54, d * 0.8)
    m.surface = tile.enamel
  })
}
/** A small round hood the air goes out by. */
function vent(m: Cut, x: number, z: number): void {
  m.lathe((_, j) => [STONE.face, tyre, cream, gold][j]!, [[BACK.grass, 0.5, 0.5, x, z], [0.75, 0.42, 0.42, x, z], [1.05, 0.42, 0.42, x, z], [1.12, 0.78, 0.78, x, z], [1.42, 0.16, 0.16, x, z]], 7)
}

/** Over the back: a broad band that runs through, or one broken into bars that says it does not reach. */
const BAND = { y: 0.62, wide: 4.2, in: 2.6 } as const
function band(m: Cut, on: On, long: number, lit: Lit, pieces = 1): void {
  const lay = (ink: string, half: number, y: number, a: number, b: number): void => m.quad(ink, on(-half, b, y), on(half, b, y), on(half, a, y), on(-half, a, y))
  if (lit === 'serves') {
    for (let i = 0; i < pieces; i++) { lay(ink, BAND.wide / 2 + 0.3, BAND.y, i / pieces, (i + 1) / pieces); lay(paper, BAND.wide / 2, BAND.y + 0.04, i / pieces, (i + 1) / pieces); lay(lemon, BAND.in / 2, BAND.y + 0.08, i / pieces, (i + 1) / pieces) }
    return
  }
  // A round spot every six metres, and nothing between.
  const n = Math.max(1, Math.round(long / 6))
  for (let i = 0; i < n; i++) { const [x, , z] = on(0, (i + 0.5) / n, 0); m.disc(ink, x, BAND.y, z, 2, 2, 12); m.disc(orange, x, BAND.y + 0.04, z, 1.6, 1.6, 12) }
}
/** The same round a door or before a mouth. */
function halo(m: Cut, r: number, lit: Lit): void {
  const n = 20
  for (let i = 0; i < n; i++) {
    if (lit === 'tooFar' && i % 2) continue
    const at = (k: number, by: number, y: number): V => [Math.sin((k * 2 * PI) / n) * by, y, Math.cos((k * 2 * PI) / n) * by]
    for (const [ink_, a, b, y] of [[ink, r - 0.3, r + 1.9, BAND.y], [lit === 'serves' ? paper : orange, r, r + 1.6, BAND.y + 0.04], [lit === 'serves' ? lemon : orange, r + 0.4, r + 1.2, BAND.y + 0.08]] as const) m.quad(ink_, at(i, a, y), at(i, b, y), at(i + 1, b, y), at(i + 1, a, y))
  }
}

function run(m: Cut, { joins, over, lit }: Run): void {
  if (lit !== 'still') {
    if (joins === 3) return band(m, bend, 18, lit, 6)
    if (joins === 5) return band(m, straight(-12, 12), 24, lit)
    for (let i = 0; i < 4; i++) if (joins & (1 << i)) m.at([0, 0, 0], (-i * PI) / 2, () => band(m, straight(-12, -BAND.wide / 2 - 0.3), 10, lit))
    if (lit === 'serves') { flat(m, ink, 0, BAND.y, 0, BAND.wide + 0.6, BAND.wide + 0.6); flat(m, paper, 0, BAND.y + 0.04, 0, BAND.wide, BAND.wide); flat(m, lemon, 0, BAND.y + 0.08, 0, BAND.in, BAND.in) }
    return
  }
  // Under the river nothing of it is seen, and under a walk nothing but where it goes in on either side.
  if (over === 'water') return
  if (over === 'grass' && joins === 5) {
    back(m, straight(-12, 12))
    for (const z of [-GRATE.every, 0, GRATE.every]) grate(m, [0, 0, z], 0)
    return
  }
  if (over === 'grass' && joins === 3) {
    back(m, bend, 6)
    for (const t of [0.2, 0.5, 0.8]) { const [x, , z] = bend(0, t, 0); grate(m, [x, 0, z], (-PI * t) / 2) }
    return
  }
  // Up to the paving's flowers under a walk, and to the forecourt before a mouth.
  const from = over === 'grass' ? BACK.lip : over === 'walk' ? 6.6 : 8.2
  for (let i = 0; i < 4; i++) if (joins & (1 << i)) m.at([0, 0, 0], (-i * PI) / 2, () => {
    back(m, straight(-12, -from))
    if (over !== 'grass') m.quad(STONE.joint, [-BACK.foot, 0, -from], [BACK.foot, 0, -from], [BACK.top, BACK.grass, -from], [-BACK.top, BACK.grass, -from])
    grate(m, [0, 0, over === 'grass' ? -GRATE.every : -9.6], 0)
  })
  if (over !== 'grass') return
  hub(m, joins)
  if (joins === 1 || joins === 0) grate(m, [0, 0, 0], 0)
  else vent(m, 0, 0)
}

/** A brass wheel on its shaft, `r` to the middle of its rim, turned to +z. */
function wheel(m: Cut, x: number, y: number, z: number, r: number, spokes = 6): void {
  const n = 12, rim = r * 0.17, at = (k: number, by: number, dz: number): V => [x + Math.sin((k * 2 * PI) / n) * by, y + Math.cos((k * 2 * PI) / n) * by, z + dz]
  for (let i = 0; i < n; i++) {
    m.quad(gold, at(i, r - rim, 0.1), at(i + 1, r - rim, 0.1), at(i + 1, r + rim, 0.1), at(i, r + rim, 0.1))
    m.quad('#c98a1d', at(i, r + rim, 0.1), at(i + 1, r + rim, 0.1), at(i + 1, r + rim, -0.12), at(i, r + rim, -0.12))
  }
  for (let i = 0; i < spokes / 2; i++) m.at([x, y, z], 0, () => m.panel(gold, 0, 0, 0.04, r * 0.17, 2 * r), 1, (i * 2 * PI) / spokes)
  m.at([x, y, z], 0, () => m.post(gold, 0, 0.04, 0, r * 0.24, 0.24, r * 0.2, 7), 1, 0, PI / 2)
}
/** The outline of a round-headed opening, from its left foot over its head to its right one: half `w` wide, straight up to `spring`. */
const headed = (w: number, spring: number, n: number): (readonly [number, number])[] => [[-w, 0], ...Array.from({ length: n + 1 }, (_, i): readonly [number, number] => { const a = PI - (PI * i) / n; return [w * Math.cos(a), spring + w * Math.sin(a)] }), [w, 0]]
/** The strip between two such outlines of as many corners, facing +z. */
function between(m: Cut, inner: readonly (readonly [number, number])[], outer: readonly (readonly [number, number])[], z: number, inks: (i: number) => string): void {
  for (let i = 0; i + 1 < inner.length; i++) { const [a, b, c, d] = [inner[i]!, inner[i + 1]!, outer[i + 1]!, outer[i]!]; m.quad(inks(i), [a[0], a[1], z], [b[0], b[1], z], [c[0], c[1], z], [d[0], d[1], z]) }
}
function lamp(m: Cut, x: number, y: number, z: number, r: number): void {
  m.surface = tile.evening
  m.lathe(cream, [[y - r, r * 0.5, r * 0.5, x, z], [y, r, r, x, z], [y + r, r * 0.5, r * 0.5, x, z]], 6)
  m.surface = tile.enamel
}
/** Grass drawn over what lies under it: half rounds along -z, each its place, half its width and its height. */
function turf(m: Cut, rows: readonly (readonly [z: number, w: number, h: number])[], n = 8): void {
  m.surface = tile.slope
  const arch = rows.map(([z, w, h]) => Array.from({ length: n + 1 }, (_, i): V => { const a = PI - (PI * i) / n; return [w * Math.cos(a), Math.max(0, h * Math.sin(a)), z] }))
  for (let j = 1; j < arch.length; j++) for (let i = 0; i < n; i++) m.quad('#ffffff', arch[j - 1]![i]!, arch[j - 1]![i + 1]!, arch[j]![i + 1]!, arch[j]![i]!)
  m.surface = tile.enamel
}

function door(m: Cut, { from, lit }: Door): void {
  if (lit !== 'still') return halo(m, 4.4, lit)
  // The last of the way, from the fence.
  m.at([0, 0, 0], from === 'behind' ? 0 : from === 'left' ? PI / 2 : -PI / 2, () => back(m, straight(-4.6, -2)))
  m.at([0, 0, 0], 0, () => hood(m), DOOR_SCALE)
}
/** A quarter larger than a man needs, so that it is seen from far off; no deeper, or it would come through the fence. */
const DOOR_SCALE: V = [1.28, 1.28, 1]
/** A half round of stone, grown over behind. */
function hood(m: Cut): void {
  const n = 8, z = 1.5, outer = headed(2.75, 1.9, n), inner = headed(1.42, 1.72, n)
  turf(m, [[z - 0.5, 2.6, 4.45], [z - 2.4, 2.6, 4.2], [z - 4, 2.3, 2.6], [z - 4.9, 1.7, 0.4]], n)
  for (let i = 0; i + 1 < outer.length; i++) { const [a, b] = [outer[i]!, outer[i + 1]!]; m.quad(i % 2 ? STONE.shade : STONE.joint, [a[0], a[1], z], [b[0], b[1], z], [b[0], b[1], z - 0.9], [a[0], a[1], z - 0.9]) }
  between(m, inner, outer, z, (i) => (i % 2 ? STONE.face : STONE.shade))
  // The door: a thick rim, the leaf set in it, its hinges and dogs, and the wheel.
  const rim = headed(1.42, 1.72, n), leaf = headed(1.16, 1.72, n)
  between(m, leaf, rim, z + 0.14, () => zinc)
  for (let i = 0; i + 1 < leaf.length; i++) m.tri('#1d7f8c', [0, 1.5, z + 0.08], [leaf[i]![0], leaf[i]![1], z + 0.08], [leaf[i + 1]![0], leaf[i + 1]![1], z + 0.08])
  m.tri('#1d7f8c', [0, 1.5, z + 0.08], [-1.16, 0, z + 0.08], [1.16, 0, z + 0.08])
  for (const y of [0.62, 2.3]) m.box(steel, -1.18, y, z + 0.2, 0.62, 0.3, 0.2)
  for (const [x, y] of [[1.2, 0.7], [1.2, 2.2], [0, 2.98]] as const) m.box(gold, x, y, z + 0.2, 0.26, 0.26, 0.16)
  wheel(m, 0.06, 1.55, z + 0.34, 0.86)
  // A sill to step over, a threshold before it, and its lamp.
  m.box(STONE.face, 0, 0.13, z + 0.75, 3.7, 0.26, 1.5, false)
  lamp(m, 0, 4.02, z + 0.3, 0.34)
  m.shadowShape((s) => { s.panel(ink, 0, 2.2, z, 5, 4.4); s.box(ink, 0, 1.7, z - 1.9, 4.6, 3.4, 3.4) })
}

/** A keepers' cart with its feed, its front to +z. */
function cart(m: Cut, x: number, z: number, yaw: number): void {
  m.at([x, 0, z], yaw, () => {
    m.box(tyre, 0, 0.5, 0, 1.7, 0.3, 3.9, false)
    for (const s of [-1, 1]) for (const at of [-1.3, 1.35]) m.at([s * 0.92, 0.42, at], 0, () => m.post(tyre, 0, 0, 0, 0.42, 0.26, 0.42, 7), 1, PI / 2)
    m.box('#2aa39b', 0, 0.95, 1.35, 1.75, 0.7, 1.1, false)
    m.box(cream, 0, 2.3, 0.75, 1.85, 0.14, 2, false)
    for (const s of [-1, 1]) for (const at of [-0.1, 1.6]) m.box(cream, s * 0.82, 1.7, at, 0.1, 1.2, 0.1, false)
    m.box(gold, 0, 0.85, -1.15, 1.8, 0.45, 1.7, false)
    m.box('#ffce63', -0.35, 1.25, -1.2, 0.85, 0.6, 1.2, false)
    m.box('#8fcf5a', 0.48, 1.2, -1.1, 0.6, 0.5, 1, false)
  })
}

function mouth(m: Cut, { yard, lit }: Mouth): void {
  if (lit !== 'still') return m.at([0, 0, 3], 0, () => halo(m, 6, lit))
  const z = -1, side = yard === 'left' ? -1 : 1
  // The forecourt: pale slabs from the arch to the yard's own gate.
  const paved: V[] = yard === 'front' ? [[-4.6, 0.05, z], [4.6, 0.05, z], [4.9, 0.05, 7], [7.6, 0.05, 12], [-7.6, 0.05, 12], [-4.9, 0.05, 7]]
    : [[-4.6 * side, 0.05, z], [4.6 * side, 0.05, z], [8, 0.05, -4.6], [12, 0.05, -7], [12, 0.05, 7.4], [-3.4, 0.05, 7.4], [-4.6, 0.05, 6]].map(([x, y, w], i): V => [i < 2 ? x! : x! * side, y!, w!])
  const mid: V = yard === 'front' ? [0, 0.05, 5] : [4 * side, 0.05, 3]
  m.surface = tile.enamel
  for (let i = 0; i < paved.length; i++) m.tri('#eadcb9', mid, paved[i]!, paved[(i + 1) % paved.length]!)
  // The cart's two tracks, and joints across them.
  const way: V[] = yard === 'front' ? [[0, 0.08, -2.4], [0, 0.08, 4], [0, 0.08, 12]] : [[0, 0.08, -2.4], [0, 0.08, 1.6], [1.2 * side, 0.08, 3.4], [3.4 * side, 0.08, 4], [12 * side, 0.08, 4]]
  for (let i = 1; i < way.length; i++) { const [a, b] = [way[i - 1]!, way[i]!], l = Math.hypot(b[0] - a[0], b[2] - a[2]), [nx, nz] = [-(b[2] - a[2]) / l, (b[0] - a[0]) / l]; for (const s of [-0.85, 0.85]) m.quad('#c4b089', [a[0] + nx * (s - 0.24), 0.08, a[2] + nz * (s - 0.24)], [b[0] + nx * (s - 0.24), 0.08, b[2] + nz * (s - 0.24)], [b[0] + nx * (s + 0.24), 0.08, b[2] + nz * (s + 0.24)], [a[0] + nx * (s + 0.24), 0.08, a[2] + nz * (s + 0.24)]) }
  // The hill over it, down to the grass behind.
  turf(m, [[z - 0.7, 4.95, 6.3], [z - 3.3, 4.95, 5.9], [z - 6.2, 4.5, 3.9], [z - 8.8, 3.7, 1.6], [z - 10.6, 2.9, 0.3]], 10)
  // The arch: a wall with a round opening, its stones in two inks, a coping over all.
  const n = 10, hole = headed(2.7, 2.5, n), stones = headed(3.55, 2.5, n), wall = headed(5, 1.5, n), cope = headed(5.35, 1.5, n)
  between(m, stones, wall, z, () => STONE.face)
  between(m, hole, stones, z + 0.22, (i) => (i % 2 ? paper : STONE.joint))
  for (let i = 0; i + 1 < stones.length; i++) { const [a, b] = [stones[i]!, stones[i + 1]!]; m.quad(STONE.joint, [a[0], a[1], z + 0.22], [b[0], b[1], z + 0.22], [b[0], b[1], z], [a[0], a[1], z]) }
  between(m, wall, cope, z + 0.25, () => paper)
  for (let i = 0; i + 1 < cope.length; i++) { const [a, b] = [cope[i]!, cope[i + 1]!]; m.quad(i % 2 ? paper : STONE.shade, [a[0], a[1], z + 0.25], [b[0], b[1], z + 0.25], [b[0], b[1], z - 0.95], [a[0], a[1], z - 0.95]) }
  // Inside it goes on into the dark: vault, floor, and two lights on the way down.
  for (let i = 0; i + 1 < hole.length; i++) { const [a, b] = [hole[i]!, hole[i + 1]!]; m.wash('#3d6166', STONE.deep, [a[0], a[1], z + 0.22], [b[0], b[1], z + 0.22], [b[0], b[1], z - 3], [a[0], a[1], z - 3]) }
  m.wash('#cdbd98', STONE.deep, [-2.7, 0.06, z + 0.2], [2.7, 0.06, z + 0.2], [2.7, 0.06, z - 3], [-2.7, 0.06, z - 3])
  for (let i = 0; i + 1 < hole.length; i++) m.tri(STONE.deep, [0, 1, z - 3], [hole[i]![0], hole[i]![1], z - 3], [hole[i + 1]![0], hole[i + 1]![1], z - 3])
  m.tri(STONE.deep, [0, 1, z - 3], [2.7, 0, z - 3], [-2.7, 0, z - 3])
  for (const s of [-1, 1]) lamp(m, s * 2.35, 3.1, z - 1.6, 0.3)
  // The wheel over it, the same as at every door; a lamp on either hand; and the cart.
  m.at([0, 5.95, z + 0.32], 0, () => { m.panel(STONE.dark, 0, 0, 0, 0.1, 0.1); wheel(m, 0, 0, 0.08, 0.72) })
  for (const s of [-1, 1]) { m.box(STONE.shade, s * 4.45, 0.95, z + 1, 1, 1.9, 1, false); m.box(paper, s * 4.45, 2, z + 1, 1.25, 0.25, 1.25, false); lamp(m, s * 4.45, 2.65, z + 1, 0.52) }
  cart(m, yard === 'front' ? 3.1 : -2.6 * side, yard === 'front' ? 5.4 : 4.6, yard === 'front' ? PI * 0.96 : side * 0.5 * PI)
  m.shadowShape((s) => { s.panel(ink, 0, 3, z, 10, 6); s.box(ink, 0, 2.2, z - 3.6, 9, 4.4, 6); s.box(ink, yard === 'front' ? 3.1 : -2.6 * side, 1.2, yard === 'front' ? 5.4 : 4.6, 2, 2.4, 3) })
  m.surface = tile.enamel
}

export const a: Staffway = { run, door, mouth }
