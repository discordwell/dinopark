// The cliffs (R275): what is drawn for them, and the sizes every piece agrees on. Metres, +Y up, a cell is 24 m; a piece
// stands at the middle of its footprint with its front to +Z, as every heart's does (areas/hearts.ts).
import { BufferAttribute, BufferGeometry, Float32BufferAttribute, Mesh, ShapeUtils, Vector2 } from 'three'
import { keepsItsCorners } from '../../../../../gfx/form/bySize.ts'
import type { AssetInstance } from '../../../../../contract/assets.ts'
import type { Cut, Press } from '../../ink.ts'

export const CLIFF = {
  /** One standing rock fills a cell; its top is flat here, where a mast's foot is. */
  cragTopM: 22,
  /** A mast's head over its foot: the net's rope runs across it. */
  mastM: 30,
  /** The gorge: its opening in the ground, and how far down its floor lies. */
  gorge: { w: 192, d: 72, deepM: 27 },
  /** A lookout's footprint, and its deck over the ground. */
  lookout: { side: 48, deckM: 15 },
} as const

/** What a pteranodon is doing. `flap` beats once a second, `glide` holds its wings out, `dive` folds them back; it stands on all fours and hangs head down. */
export type FlyerClip = 'flap' | 'glide' | 'dive' | 'stand' | 'hang'

/** The day's cliffs, piece by piece. */
export interface CliffHand {
  /** A pteranodon 7 m from wing tip to wing tip, its beak to +Z, its feet (or its belly in the air) at y 0. `ink` is its hide. */
  flyer(press: Press, ink: string | null): AssetInstance
  /** One cell of standing rock, 24 by 24 at its foot and `CLIFF.cragTopM` high; `joins` says which sides more rock stands against. */
  crag(m: Cut, seed: number, joins: { readonly n: boolean; readonly e: boolean; readonly s: boolean; readonly w: boolean }): void
  /** A mast on a crag, its foot at y 0. */
  mast(m: Cut): void
  /** A deck on legs, 48 by 48: guests come up stairs at its back (-Z) and look out over its front (+Z). */
  lookout(m: Cut): void
  /** The edge of the gorge's opening on the ground, a simple outline of [x, z], counter-clockwise from above, within 192 by 72. */
  readonly opening: readonly (readonly [number, number])[]
  /** What is down in the gorge, as it would truly stand: y from 0 to -27. The screen lays it behind the opening. */
  gorge(m: Cut): void
  /** What stands round the opening, on the ground. */
  rim(m: Cut): void
  /** Where they land and hang in the gorge: true places, y below 0. `facing` is the way its beak points (0 is +Z); a hanging one's back is to the rock behind it. */
  readonly perches: readonly Perch[]
  /** The net's inks and its strands (its shape is worked out from the masts: net.ts). */
  readonly net: NetInk
}

export interface Perch { readonly x: number; readonly y: number; readonly z: number; readonly facing: number; readonly hang: boolean }

export interface NetInk {
  readonly rope: string
  readonly edge: string
  /** Metres between two strands, and how thick each is drawn. */
  readonly gap: number
  readonly strand: number
  /** How much of what is behind a strand it hides, over the top and down the sides, 0 to 1. */
  readonly veil: number
  readonly sides: number
  readonly shade: string
  /** How dark the ground under it is, 0 to 1. */
  readonly dark: number
}

/** From the ground toward the day's camera, whose angle never changes (gfx/rigs/iso.ts): what one metre up runs along x and along z. */
const RUN = Math.cos(Math.PI / 6) * Math.SQRT1_2 / Math.sin(Math.PI / 6)
/** Where what is below the ground is laid: a slab this thick on top of it, the deepest at its foot. */
const SLAB = { from: 0.25, thick: 0.9 }

/**
 * What lies under the ground, moved up the camera's own line until it lies on top of it, and cut to the opening. One
 * angle, no vanishing point: it looks exactly as the hole would, and hides itself as the hole would.
 */
export function sunk(mesh: Mesh, opening: readonly (readonly [number, number])[], deepM: number): Mesh {
  const g = mesh.geometry
  if (!g.getAttribute('normal')) g.computeVertexNormals()
  const p = g.getAttribute('position'), names = Object.keys(g.attributes).filter((n) => n !== 'position')
  const attrs = names.map((n) => g.getAttribute(n) as BufferAttribute)
  type Corner = { x: number; z: number; y: number; rest: number[] }
  const corner = (i: number): Corner => {
    const y = p.getY(i)
    // `x`, `z` where its line to the camera passes the ground: what the opening is cut by.
    return { x: p.getX(i) - y * RUN, z: p.getZ(i) - y * RUN, y, rest: attrs.flatMap((a) => Array.from({ length: a.itemSize }, (_, k) => a.array[i * a.itemSize + k] as number)) }
  }
  const mix = (a: Corner, b: Corner, k: number): Corner => ({ x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k, y: a.y + (b.y - a.y) * k, rest: a.rest.map((v, i) => v + (b.rest[i]! - v) * k) })
  const shape = opening.map(([x, z]) => new Vector2(x, z))
  const parts = ShapeUtils.triangulateShape(shape, []).map((t) => t.map((i) => shape[i]!))
  const pos: number[] = [], out: number[][] = attrs.map(() => [])
  const put = (c: Corner): void => {
    const y = SLAB.from + (SLAB.thick * (c.y + deepM)) / deepM
    pos.push(c.x + y * RUN, y, c.z + y * RUN)
    let k = 0
    attrs.forEach((a, i) => { for (let j = 0; j < a.itemSize; j++) out[i]!.push(c.rest[k++]!) })
  }
  for (let i = 0; i < p.count; i += 3) {
    const tri = [corner(i), corner(i + 1), corner(i + 2)]
    for (const part of parts) {
      let poly = tri
      for (let e = 0; e < 3 && poly.length; e++) {
        const a = part[e]!, b = part[(e + 1) % 3]!, inside = (c: Corner): number => (b.x - a.x) * (c.z - a.y) - (b.y - a.y) * (c.x - a.x)
        const way = Math.sign((b.x - a.x) * (part[(e + 2) % 3]!.y - a.y) - (b.y - a.y) * (part[(e + 2) % 3]!.x - a.x))
        const next: Corner[] = []
        poly.forEach((c, k) => {
          const d = poly[(k + 1) % poly.length]!, ic = inside(c) * way, id = inside(d) * way
          if (ic >= 0) next.push(c)
          if (ic >= 0 !== id >= 0) next.push(mix(c, d, ic / (ic - id)))
        })
        poly = next
      }
      for (let k = 2; k < poly.length; k++) { put(poly[0]!); put(poly[k - 1]!); put(poly[k]!) }
    }
  }
  const made = new BufferGeometry()
  made.setAttribute('position', new Float32BufferAttribute(pos, 3))
  attrs.forEach((a, i) => made.setAttribute(names[i]!, new Float32BufferAttribute(out[i]!, a.itemSize)))
  g.dispose()
  return keepsItsCorners(new Mesh(made, mesh.material))
}

/** A point below the ground, moved the same way: where something that flies down there is drawn (y 0 and over stay as they are). */
export const unsunk = (x: number, y: number, z: number, deepM: number): readonly [number, number, number] => {
  if (y >= 0) return [x, y, z]
  const to = SLAB.from + SLAB.thick * (1 + y / deepM) + 0.6
  return [x + (to - y) * RUN, to, z + (to - y) * RUN]
}
