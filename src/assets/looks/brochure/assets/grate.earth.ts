import { Cut, define, instance, random, tile, type V } from '../kit.ts'
import { ACROSS, HEAP, IRON, RUST, SOD, SOIL, STONE, TOP } from '../caveIn.ts'

// Earth on the floor of a keepers' tunnel under an iron grate. 0 and 1: what has trickled down under one that something heavy treads on, little and more. 2: what came down with it, against the wall at +X, the iron in it: he climbs out over it. 3: the same in the middle of a crossing.
// `on`: seconds since it came down.
export default define('grate.earth', (press, variant) => {
  const m = new Cut(press), next = random(71 + variant * 13)
  m.surface = tile.outcrop
  const lump = (x: number, y: number, z: number, r: number, ink: string): void => m.at([x, y, z], next() * 6, () => m.lathe(ink, [[-r * 0.5, r * 0.7, r * 0.8], [0, r, r * 0.9], [r * 0.6, r * 0.45, r * 0.5]], 5), 1, next() * 0.8, next() * 0.8)
  if (variant < 2) {
    const r = variant === 0 ? 0.42 : 0.72, h = variant === 0 ? 0.07 : 0.2
    m.lathe((i) => SOIL[i % 4]!, [[0.005, r, r * 1.25], [h * 0.5, r * 0.6, r * 0.75], [h, 0.05, 0.06]], 9, false)
    for (let k = 0; k < (variant === 0 ? 9 : 20); k++) { const a = next() * 6.28, d = r * (0.5 + 0.9 * next()); lump(Math.sin(a) * d, 0.02, Math.cos(a) * d * 1.3, 0.025 + 0.04 * next(), SOIL[k % 4]!) }
    return instance(m.finish(false), { idle: 1, on: 1e9 })
  }
  // The heap: high at the wall and steep, or a cone; broken sods and stones of the frame in it.
  const wall = variant === 2, [out, along, high] = wall ? [HEAP.out, HEAP.along, HEAP.high] : [HEAP.middle, HEAP.middle, HEAP.high * 0.75], cols = 7, rows = 5
  const at = (i: number, j: number): V => {
    const u = i / (rows - 1), v = (2 * j) / (cols - 1) - 1, rough = 1 + 0.16 * Math.sin(i * 5.1 + j * 7.7)
    return wall ? [out / 2 - out * u, Math.max(0, high * (1 - u ** 1.3) * (1 - Math.abs(v) ** 2.4) * rough), along * v] : [out * u * Math.sin(v * Math.PI), Math.max(0, high * (1 - u) ** 1.1 * rough), out * u * Math.cos(v * Math.PI)]
  }
  for (let i = 0; i + 1 < rows; i++) for (let j = 0; j + 1 < cols; j++) { const [a, b, c, d] = [at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)]; m.quad(SOIL[(i * 3 + j) % 4]!, a, b, c, d); m.quad(SOIL[(i * 3 + j) % 4]!, d, c, b, a) }
  const on = (u: number, v: number): V => { const p = at(Math.round(u * (rows - 1)), Math.round(((v + 1) / 2) * (cols - 1))); return p }
  for (let k = 0; k < 16; k++) { const [x, y, z] = on(0.15 + 0.8 * next(), next() * 1.7 - 0.85); lump(x, y + 0.02, z, 0.06 + 0.11 * next(), SOIL[k % 4]!) }
  m.surface = tile.enamel
  for (const [u, v, a, s] of [[0.3, -0.5, 0.6, 1], [0.6, 0.5, -0.9, 0.8], [0.2, 0.3, 2.2, 1.1]] as const) { const [x, y, z] = on(u, v); m.at([x, y + 0.07, z], a, () => { m.box(SOIL[2], 0, 0, 0, 0.5 * s, 0.13, 0.36 * s); m.box(SOD[k(a)]!, 0, 0.08, 0, 0.5 * s, 0.05, 0.36 * s) }, 1, 0.35, -0.3) }
  for (const [u, v, a] of [[0.5, -0.1, 0.4], [0.75, 0.75, 1.3]] as const) { const [x, y, z] = on(u, v); m.at([x, y + 0.08, z], a, () => m.box(STONE[0], 0, 0, 0, 0.44, 0.15, 0.24), 1, 0.5, 0.2) }
  // The iron lies aslant over it, and its lower end does not reach over the gap.
  const reach = wall ? out / 2 - 0.02 : HEAP.middle
  for (let n = 0; n < 6; n++) { const z = (wall ? -0.62 : -0.4) + n * (wall ? 0.22 : 0.15); m.beam(n % 3 === 1 ? RUST : IRON, [wall ? out / 2 - 0.12 : 0.35, high * (0.98 - 0.03 * n), z + 0.1], [-reach + 0.07 * (n % 2), 0.08 + 0.05 * (n % 3), z - 0.08], 0.05) }
  m.beam(IRON, [wall ? out / 2 - 0.5 : 0, high * 0.66, wall ? -0.75 : -0.5], [wall ? out / 2 - 0.42 : 0.05, high * 0.6, wall ? 0.68 : 0.5], 0.06)
  const heap = m.finish(false), root = new Cut(press).finish(), clods = new Cut(press)
  root.add(heap)
  clods.surface = tile.outcrop
  // What comes down through the air with it.
  const parts = Array.from({ length: 14 }, (_, n) => { const r = 0.07 + 0.13 * next(), c = new Cut(press); c.surface = tile.outcrop; c.lathe(SOIL[n % 4]!, [[-r * 0.6, r * 0.7, r * 0.8], [0, r, r], [r * 0.7, r * 0.4, r * 0.5]], 5); const mesh = c.finish(false); root.add(mesh); return { mesh, x: (next() * 2 - 1) * (wall ? out / 2 : ACROSS * 0.6), z: (next() * 2 - 1) * along, after: 0.32 * next(), spin: 3 + 6 * next() } })
  return instance(root, { idle: 1, on: 1e9 }, (clip, t) => {
    const s = clip === 'on' ? t : 9, grown = Math.min(1, s / 0.5)
    heap.scale.set(1, Math.max(0.02, grown ** 0.7), 1)
    for (const p of parts) { const f = s - p.after, y = TOP - 4.9 * f * f; p.mesh.visible = f > 0 && y > 0.1; p.mesh.position.set(p.x, p.mesh.visible ? y : 0.2, p.z); p.mesh.rotation.set(f * p.spin, 0, f * p.spin * 0.7) }
  })
})
const k = (a: number): number => (a > 0 ? 0 : 1)
