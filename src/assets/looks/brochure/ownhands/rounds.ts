import { type BufferAttribute, type Matrix4, type Mesh, Vector3 } from 'three'
import { Cut, PI, tau, tile, type Press, type V } from '../ink.ts'

/**
 * lane/no-screen, 2026-12-22 (R238): the small things your hands hold, several of them in one draw: rounds in a palm, fired cases falling.
 * `put` stands the first `n` where their matrices say; the rest are folded to a point.
 */
export interface Pieces {
  readonly mesh: Mesh
  put(at: readonly Matrix4[]): void
}

/** `count` copies of what `draw` cuts, moved one by one. */
export function createPieces(press: Press, count: number, draw: (m: Cut) => void): Pieces {
  const m = new Cut(press)
  for (let i = 0; i < count; i++) draw(m)
  const mesh = m.finish(false)
  mesh.frustumCulled = false
  const position = mesh.geometry.getAttribute('position') as BufferAttribute
  const normal = mesh.geometry.getAttribute('normal') as BufferAttribute
  const rest = (position.array as Float32Array).slice()
  const facing = (normal.array as Float32Array).slice()
  const each = position.count / count
  const v = new Vector3()
  return {
    mesh,
    put(at) {
      for (let k = 0; k < count; k++) {
        const to = at[k]
        for (let i = k * each; i < (k + 1) * each; i++) {
          if (to === undefined) {
            position.setXYZ(i, 0, 0, 0)
            continue
          }
          v.fromArray(rest, i * 3).applyMatrix4(to)
          position.setXYZ(i, v.x, v.y, v.z)
          v.fromArray(facing, i * 3).transformDirection(to)
          normal.setXYZ(i, v.x, v.y, v.z)
        }
      }
      mesh.visible = at.length > 0
      position.needsUpdate = normal.needsUpdate = true
    },
  }
}

/** How bright each side of a round is, from +y on: it shines by itself, so its roundness is painted, bright on top and dark along the sides, and stands off the skin it lies on. */
const SHINE = [0.86, 1.22, 0.86, 0.5, 0.4, 0.5] as const
const lit = (hex: string, k: number): string => `#${[1, 3, 5].map((i) => Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * k)).toString(16).padStart(2, '0')).join('')}`
const turned = (m: Cut, colours: readonly string[], rings: readonly (readonly [number, number])[], n = 6): void => {
  const p = (r: number, z: number, i: number): V => [Math.sin((tau * i) / n) * r, Math.cos((tau * i) / n) * r, z]
  for (let j = 1; j < rings.length; j++) for (let i = 0; i < n; i++) {
    const [r0, z0] = rings[j - 1]!
    const [r1, z1] = rings[j]!
    m.quad(lit(colours[j - 1]!, SHINE[i % SHINE.length]!), p(r1, z1, i), p(r1, z1, i + 1), p(r0, z0, i + 1), p(r0, z0, i))
  }
}

/** A .44 round, its point along -z, its rim at z 0.021. */
/** R389: a treat of the stables: leaves and grain pressed into the shape of a leaf, a hand's breadth long. */
export function cutTreat(m: Cut): void {
  m.box('#6f7d3a', 0, 0, 0, 0.062, 0.05, 0.02)
  m.box('#7f8c46', 0, 0.03, 0, 0.042, 0.03, 0.018)
  m.box('#5d6930', 0, -0.03, 0, 0.034, 0.03, 0.017)
  m.box('#a9a35c', 0, 0.002, 0.0105, 0.008, 0.088, 0.003)
  for (const s of [-1, 1]) m.box('#a9a35c', s * 0.014, 0.01, 0.0105, 0.022, 0.006, 0.003)
}

export function cutRound(m: Cut): void {
  m.surface = tile.lens
  // Its nose is copper with a little lead: grey as it was, half of every round in his palm was the night's own grey, and six could not be counted (2026-12-27).
  turned(m, ['#77726a', '#a55a34', '#8d6326', '#b07d33', '#c9953f', '#c9953f'], [[0.0012, -0.0215], [0.0042, -0.0165], [0.0058, -0.0075], [0.0058, 0.006], [0.0059, 0.0175], [0.0072, 0.0178], [0.0072, 0.021]])
  const n = 6
  for (let i = 0; i < n; i++) m.tri('#8f6424', [0, 0, 0.0211], [Math.sin((tau * (i + 1)) / n) * 0.0072, Math.cos((tau * (i + 1)) / n) * 0.0072, 0.0211], [Math.sin((tau * i) / n) * 0.0072, Math.cos((tau * i) / n) * 0.0072, 0.0211])
}

/** A fired case: the brass without its ball, open and black at the mouth. */
export function cutCase(m: Cut): void {
  m.surface = tile.lens
  turned(m, ['#050403', '#4a3a20', '#77602f', '#5c4826', '#94763d'], [[0.001, -0.004], [0.0052, -0.0075], [0.0058, -0.0076], [0.0059, 0.0175], [0.0072, 0.0178], [0.0072, 0.021]])
}

/** The carton, held: card, plain. */
export function cutCarton(m: Cut): void {
  m.surface = tile.enamel
  m.box('#8d8168', 0, 0, 0, 0.052, 0.068, 0.036)
  m.panel('#5c5340', 0, 0.012, 0.0182, 0.04, 0.02)
  m.at([0, 0.0345, 0], 0, () => m.panel('#a4977b', 0, 0, 0, 0.05, 0.034), 1, 0, -PI / 2)
}
