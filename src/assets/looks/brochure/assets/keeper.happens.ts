import { Cut, define, instance, PI, tile, type V } from '../kit.ts'
import { clamp } from '../motion.ts'
import { K, SECTION, pipe } from '../keeper.ts'
import type { Light } from '../press.ts'

// What happens once in a keepers' tunnel (R354; src/core/view/belowView.ts), laid over a plain bay, everything on the wall at -Z: 0 a main with a split seam, and the steam out of it; 1 a
// loudspeaker over a lamp that lights when it speaks; 2 a telephone on its board, its bells and its lamp.
const wall = -SECTION.wall
export default define('keeper.happens', (press, variant) => {
  const m = new Cut(press)
  if (variant === 0) {
    pipe(m, K.lagging, -2, 2, 2.05, wall + 0.24, 0.13, 8)
    for (const x of [-1.5, 1.4]) m.box(K.iron, x, 2.05, wall + 0.14, 0.08, 0.34, 0.24)
    m.box(K.rust, 0, 2.05, wall + 0.24, 0.34, 0.3, 0.3)
    m.box(K.soot, 0.02, 2.0, wall + 0.4, 0.2, 0.04, 0.02)
    const root = m.finish(false), jet = new Cut(press)
    // Three sheets of it, one behind another, that widen as they cross.
    const puff = (x: number, y: number, z: number, r: number, col: string): void => jet.at([x, y, z], 0, () => jet.disc(col, 0, 0, 0, r, r * 0.8, 9, 0.35), 1, 0, PI / 2)
    for (let i = 0; i < 9; i++) for (const s of [-0.22, 0, 0.24]) puff(s * (1 + i * 0.35), 2.0 - i * 0.05 + 0.12 * Math.sin(i * 2.3 + s * 9), wall + 0.5 + i * 0.29, 0.13 + i * 0.055, i % 2 ? '#aebdb8' : '#8b9c97')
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
    const root = m.finish(false), lamp = new Cut(press)
    lamp.surface = tile.interlock
    lamp.box('#ffb45e', 0, 1.9, wall + 0.17, 0.09, 0.09, 0.04)
    const lit = lamp.finish(false)
    root.add(lit)
    return instance(root, { idle: 1, on: 1e9 }, (clip, t) => { lit.visible = clip === 'on' && t < 6.3 })
  }
  // A telephone: its board, two bells, the box, the hook with the piece on it.
  m.box('#5f472b', 0, 1.5, wall + 0.04, 0.5, 0.86, 0.06)
  m.box('#22292a', 0, 1.42, wall + 0.14, 0.32, 0.4, 0.16)
  m.at([0, 1.44, wall + 0.225], 0, () => { m.disc(K.bone, 0, 0, 0, 0.11, 0.11, 12); m.disc('#22292a', 0, 0.004, 0, 0.05, 0.05, 8); for (let i = 0; i < 8; i++) { const a = 0.6 + i * 0.62; m.disc('#22292a', 0.08 * Math.sin(a), 0.006, 0.08 * Math.cos(a), 0.014, 0.014, 5) } }, 1, 0, PI / 2)
  m.box('#7a2a22', 0, 1.02, wall + 0.06, 0.36, 0.05, 0.03)
  const root = m.finish(false), bells = new Cut(press), piece = new Cut(press), lamp = new Cut(press)
  for (const s of [-1, 1]) bells.at([s * 0.1, 1.79, wall + 0.12], 0, () => bells.lathe('#d2a84c', [[0, 0.08, 0.08], [0.05, 0.05, 0.05], [0.06, 0.01, 0.01]], 9, false), 1, 0, PI / 2)
  piece.box('#22292a', 0, 1.67, wall + 0.17, 0.36, 0.05, 0.06)
  for (const s of [-1, 1]) piece.box('#22292a', s * 0.16, 1.63, wall + 0.19, 0.08, 0.1, 0.09)
  lamp.surface = tile.interlock
  lamp.box('#ff8a4a', 0.19, 1.86, wall + 0.1, 0.06, 0.06, 0.05)
  const [b, p, l] = [bells.finish(false), piece.finish(false), lamp.finish(false)]
  root.add(b, p, l)
  return instance(root, { idle: 1, on: 1e9 }, (clip, t) => {
    // Two rings and a rest, as it is heard.
    const k = t % 2.7, rings = clip === 'on' && (k < 0.75 || (k > 0.95 && k < 1.7)), shake: V = [0.012 * Math.sin(t * 131), 0.01 * Math.sin(t * 97), 0]
    b.position.set(...(rings ? shake : [0, 0, 0] as V)); p.position.set(0, rings ? 0.012 * Math.abs(Math.sin(t * 131)) : 0, 0)
    l.visible = clip === 'on' && (rings || k < 0.1)
  })
}, (clip, t, variant): Light[] => {
  if (clip !== 'on') return []
  if (variant === 1 && t < 6.3) return [[0, 1.9, wall + 0.6, 1.6, undefined, 'ember']]
  if (variant === 2) { const k = t % 2.7; return k < 0.75 || (k > 0.95 && k < 1.7) ? [[0.19, 1.8, wall + 0.6, 1.6, undefined, 'ember']] : [] }
  return []
})
