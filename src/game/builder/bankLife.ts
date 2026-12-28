/** The stones and the grass on the banks, for one who walks by them (R444): from above a bank is lawn with lines at its heights, and beside it was nothing at all. */
import { Group, type Object3D } from 'three'
import { Cut, lookStock, tile, type V } from '../../assets/looks/brochure/index.ts'
import type { Relief } from '../../core/view/dayRelief.ts'

const STONE = [['#b7ab96', '#cbbfa8', '#e0d5bd'], ['#a99c86', '#bdb09a', '#d6cab1'], ['#a3a294', '#b8b7a8', '#d2d0bf']] as const
const GRASS = ['#2f9a4c', '#46ad4f', '#79bf45', '#a9cf4c'] as const
/** A tuft's height for the thicket the night has there, and how many blades it has. */
const TUFT = { high: 0.42, blades: 9 } as const
/** The same throw of the dice for the same stone. */
const dice = (seed: number): (() => number) => { let s = (seed * 2654435761) >>> 0; return () => (s = (Math.imul(1664525, s) + 1013904223) >>> 0) / 4294967296 }

/** `stones` stop him, `tufts` do not (areas/footing.ts goes by the name). */
export function bankLife(on: Relief['on']): { readonly root: Object3D; dispose(): void } {
  const root = new Group(), stones = new Cut(lookStock('builder')), tufts = new Cut(lookStock('builder'))
  stones.surface = tile.outcrop
  on.forEach((s, i) => {
    const r = dice(i + 1)
    if (s.kind === 'stone') {
      // Two or three beds of stone, each set in from the one under it and tipped a little: its foot in the bank.
      const inks = STONE[i % STONE.length]!, beds = 2 + (i % 2)
      stones.at([s.x, s.y - 0.35, s.z], s.yaw, () => {
        let y = 0, w = s.r
        for (let k = 0; k < beds; k++) {
          const h = ((s.high * 0.72 + 0.35) / beds) * (0.85 + 0.3 * r()), dx = (r() - 0.5) * 0.3 * w, dz = (r() - 0.5) * 0.3 * w
          stones.at([dx, y, dz], r() * 1.2, () => stones.lathe((a, row) => inks[row === 0 ? (a % 3 === 0 ? 1 : 0) : 2]!, [[0, w, w * 0.8], [h * 0.78, w * 0.93, w * 0.74], [h, w * 0.72, w * 0.55]], 7), 1, (r() - 0.5) * 0.16, (r() - 0.5) * 0.16)
          y += h * 0.93
          w *= 0.66 + 0.12 * r()
        }
      })
      return
    }
    for (let k = 0; k < TUFT.blades; k++) {
      const a = r() * 6.283, off = r() * s.r * 0.55, h = s.high * TUFT.high * (0.6 + 0.7 * r()), lean = 0.18 + 0.3 * r(), x = s.x + Math.sin(a) * off, z = s.z + Math.cos(a) * off, wide = 0.09 + 0.05 * r()
      const p = (u: number, y: number, v: number): V => [x + Math.sin(a) * v + Math.cos(a) * u, s.y - 0.06 + y, z + Math.cos(a) * v - Math.sin(a) * u]
      const ink = GRASS[Math.floor(r() * GRASS.length)]!
      tufts.quad(ink, p(-wide, 0, 0), p(wide, 0, 0), p(wide * 0.8, h * 0.6, h * lean * 0.45), p(-wide * 0.8, h * 0.6, h * lean * 0.45))
      tufts.tri(ink, p(-wide * 0.8, h * 0.6, h * lean * 0.45), p(wide * 0.8, h * 0.6, h * lean * 0.45), p(0, h, h * lean * 1.3))
    }
  })
  const a = stones.finish(), b = tufts.finish(false)
  a.name = 'the stones'
  b.name = 'plant.tuft'
  root.add(a, b)
  return { root, dispose() { root.removeFromParent(); a.geometry.dispose(); b.geometry.dispose() } }
}
