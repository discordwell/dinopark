import { Cut, define, instance, PI, tile, type V } from '../kit.ts'
import { clamp } from '../motion.ts'
import { K, SECTION, pipe } from '../keeper.ts'
import type { Light } from '../press.ts'

// What happens once in a keepers' tunnel (R354; src/core/view/belowView.ts), laid over a plain bay, everything on the wall at -Z: 0 a main with a split seam, and the steam out of it; 1 a
// loudspeaker over a lamp that lights when it speaks; 2 a telephone on its board, its bells and its lamp; 3 a barrow with a lantern on it, by its own middle.
const wall = -SECTION.wall
export default define('keeper.happens', (press, variant) => {
  const m = new Cut(press)
  if (variant === 0) {
    pipe(m, K.lagging, -2, 2, 2.05, wall + 0.24, 0.13, 8)
    for (const x of [-1.5, 1.4]) m.box(K.iron, x, 2.05, wall + 0.14, 0.08, 0.34, 0.24)
    m.box(K.rust, 0, 2.05, wall + 0.24, 0.34, 0.3, 0.3)
    m.box(K.soot, 0.02, 2.0, wall + 0.4, 0.2, 0.04, 0.02)
    m.surface = tile.pond
    m.disc(K.water, 0.1, 0.03, wall + 0.5, 0.7, 0.4, 9, 0.2)
    const root = m.finish(false), jet = new Cut(press)
    // It is white in the dark, wherever the lamps are.
    jet.surface = tile.interlock
    // Three sheets of it, one behind another, that widen as they cross.
    const puff = (x: number, y: number, z: number, r: number, col: string): void => jet.at([x, y, z], PI / 2, () => jet.disc(col, 0, 0, 0, r, r * 0.8, 9, 0.35), 1, 0, PI / 2)
    for (let i = 0; i < 9; i++) for (const s of [-0.22, 0, 0.24]) puff(s * (1 + i * 0.35), 2.0 - i * 0.05 + 0.12 * Math.sin(i * 2.3 + s * 9), wall + 0.5 + i * 0.29, 0.13 + i * 0.055, ['#5d6b68', '#75847f', '#8c9b96'][(i + (s > 0 ? 1 : 0)) % 3]!)
    const cloud = jet.finish(false)
    root.add(cloud)
    return instance(root, { idle: 1, on: 1e9 }, (clip, t) => {
      const k = clip === 'on' ? clamp(t / 0.25) * (t < 3 ? 1 : Math.max(0.16, 1 - (t - 3) / 4)) : 0
      cloud.visible = k > 0
      cloud.scale.set(0.7 + 0.3 * k, 0.6 + 0.4 * k + 0.04 * Math.sin(t * 23), Math.max(0.01, k))
      cloud.position.set(0.02 * Math.sin(t * 31), 0.8 * (1 - (0.6 + 0.4 * k)), (wall + 0.4) * (1 - k))
    })
  }
  if (variant === 1) {
    m.box(K.iron, 0, 2.2, wall + 0.06, 0.56, 0.7, 0.1)
    m.at([0, 2.3, wall + 0.12], 0, () => m.lathe((i) => (i % 2 ? K.green : '#3d5f53'), [[0, 0.1, 0.1], [0.12, 0.13, 0.13], [0.34, 0.3, 0.3]], 10, false), 1, 0, PI / 2)
    m.at([0, 2.3, wall + 0.2], 0, () => m.disc(K.soot, 0, 0, 0, 0.13, 0.13, 9), 1, 0, PI / 2)
    m.beam(K.soot, [0.2, 1.9, wall + 0.05], [0.24, 1.15, wall + 0.03], 0.03)
    m.box(K.soot, 0, 1.9, wall + 0.13, 0.13, 0.13, 0.06)
    m.surface = tile.pond
    m.disc(K.water, 0.3, 0.03, wall + 0.4, 0.5, 0.3, 8, 0.2)
    m.surface = tile.enamel
    const root = m.finish(false), lamp = new Cut(press)
    lamp.surface = tile.interlock
    lamp.box('#ffb45e', 0, 1.9, wall + 0.17, 0.09, 0.09, 0.04)
    const lit = lamp.finish(false)
    root.add(lit)
    return instance(root, { idle: 1, on: 1e9 }, (clip, t) => { lit.visible = clip === 'on' && t < 6.3 })
  }
  if (variant === 3) {
    // A barrow, a sack on it, and somebody's lantern hung on its handle, lit. It rolls along local X (belowView.ts).
    m.box('#8a6a3c', 0, 0.42, 0, 1.3, 0.07, 0.62)
    for (const z of [-0.3, 0.3]) { m.box('#96754a', 0, 0.56, z, 1.3, 0.24, 0.04); m.beam('#7a5c34', [0.6, 0.44, z], [1.02, 0.86, z], 0.05) }
    m.box('#96754a', -0.64, 0.56, 0, 0.04, 0.24, 0.6)
    m.beam('#7a5c34', [1.02, 0.86, -0.32], [1.02, 0.86, 0.32], 0.05)
    for (const x of [-0.42, 0.42]) for (const z of [-0.34, 0.34]) m.at([x, 0.2, z], 0, () => m.lathe((i) => (i % 2 ? K.iron : K.steel), [[-0.03, 0.2, 0.2], [0.03, 0.2, 0.2]], 10), 1, 0, PI / 2)
    m.lathe((i) => (i % 3 ? '#a08a5e' : '#8d7850'), [[0.46, 0.3, 0.22, -0.18, 0], [0.7, 0.34, 0.25, -0.18, 0], [0.94, 0.24, 0.18, -0.2, 0], [1.06, 0.07, 0.06, -0.2, 0]], 8)
    m.box(K.iron, 1.02, 0.74, 0, 0.17, 0.03, 0.17); m.box(K.iron, 1.02, 0.5, 0, 0.17, 0.04, 0.17)
    m.surface = tile.interlock
    m.box('#ffc46c', 1.02, 0.62, 0, 0.11, 0.2, 0.11)
    m.surface = tile.enamel
    return instance(m.finish(false), { idle: 1, on: 1e9 }, () => {})
  }
  // A telephone: its board, two bells, the box, the hook with the piece on it.
  m.box('#5f472b', 0, 1.5, wall + 0.04, 0.5, 0.86, 0.06)
  m.box('#22292a', 0, 1.42, wall + 0.14, 0.32, 0.4, 0.16)
  m.at([0, 1.44, wall + 0.225], 0, () => { m.disc(K.bone, 0, 0, 0, 0.11, 0.11, 12); m.disc('#22292a', 0, 0.004, 0, 0.05, 0.05, 8); for (let i = 0; i < 8; i++) { const a = 0.6 + i * 0.62; m.disc('#22292a', 0.08 * Math.sin(a), 0.006, 0.08 * Math.cos(a), 0.014, 0.014, 5) } }, 1, 0, PI / 2)
  m.box('#7a2a22', 0, 1.02, wall + 0.06, 0.36, 0.05, 0.03)
  // Its book, on the floor, open.
  for (const s of [-1, 1]) m.box('#e2d8b4', 0.24 + s * 0.1, 0.06, wall + 0.42, 0.19, 0.05, 0.27)
  const root = m.finish(false), bells = new Cut(press), piece = new Cut(press), lamp = new Cut(press)
  for (const s of [-1, 1]) bells.at([s * 0.1, 1.79, wall + 0.12], 0, () => bells.lathe('#d2a84c', [[0, 0.08, 0.08], [0.05, 0.05, 0.05], [0.06, 0.01, 0.01]], 9, false), 1, 0, PI / 2)
  piece.box('#22292a', 0, 1.67, wall + 0.17, 0.36, 0.05, 0.06)
  for (const s of [-1, 1]) piece.box('#22292a', s * 0.16, 1.63, wall + 0.19, 0.08, 0.1, 0.09)
  lamp.surface = tile.interlock
  lamp.box('#ff8a4a', 0.19, 1.86, wall + 0.1, 0.06, 0.06, 0.05)
  const line = new Cut(press)
  line.beam('#22292a', [0.14, 1.3, wall + 0.2], [0.28, 1.18, wall + 0.2], 0.02, 0.02)
  const [b, p, l, cord] = [bells.finish(false), piece.finish(false), lamp.finish(false), line.finish(false)]
  root.add(b, p, l, cord)
  return instance(root, { idle: 1, on: 1e9 }, (clip, t) => {
    // Two rings and a rest, as it is heard.
    const k = t % 2.7, rings = clip === 'on' && (k < 0.75 || (k > 0.95 && k < 1.7)), shake: V = [0.012 * Math.sin(t * 131), 0.01 * Math.sin(t * 97), 0]
    b.position.set(...(rings ? shake : [0, 0, 0] as V)); p.position.set(0, rings ? 0.012 * Math.abs(Math.sin(t * 131)) : 0, 0)
    // Off its hook (`idle` at 1): it hangs beside the box on its cord.
    if (clip === 'idle' && t > 0.9) { p.rotation.z = PI / 2 - 0.12; p.position.set(1.95, 0.92, 0.02) } else p.rotation.z = 0
    cord.visible = clip === 'idle' && t > 0.9
    l.visible = clip === 'on' ? rings || k < 0.1 : t > 0.5
  })
}, (clip, t, variant): Light[] => {
  if (variant === 3) return [[1.02, 0.75, 0, 2, undefined, 'ember']]
  if (variant === 2 && clip === 'idle') return t > 0.5 ? [[0.19, 1.8, wall + 0.6, 1.2, undefined, 'ember']] : []
  if (clip !== 'on') return []
  if (variant === 0 && t < 6) return [[0, 1.8, wall + 1.1, 1.8, undefined, 'tube']]
  if (variant === 1 && t < 6.3) return [[0, 1.9, wall + 0.6, 1.6, undefined, 'ember']]
  if (variant === 2) { const k = t % 2.7; return k < 0.75 || (k > 0.95 && k < 1.7) ? [[0.19, 1.8, wall + 0.6, 1.6, undefined, 'ember']] : [] }
  return []
})
