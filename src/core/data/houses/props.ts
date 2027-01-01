/**
 * Round eleven, the built world: what of each prop is solid, in its own frame (local +Z its front), each a disc or a bar
 * with an underside and a top. The look draws each to these sizes (src/assets/looks/brochure/built/props.ts).
 */
import type { PropName } from '../../../contract/houses.ts'
import * as exact from '../../geom/exactMath.ts'

export type PropSolid =
  | { readonly disc: readonly [x: number, z: number, r: number]; readonly from: number; readonly to: number; readonly sight: boolean }
  /** A bar from (x1, z1) to (x2, z2), `thick` across, its ends round. */
  | { readonly bar: readonly [x1: number, z1: number, x2: number, z2: number, thick: number]; readonly from: number; readonly to: number; readonly sight: boolean }

const disc = (x: number, z: number, r: number, from: number, to: number, sight = true): PropSolid => ({ disc: [x, z, r], from, to, sight })
const bar = (x1: number, z1: number, x2: number, z2: number, thick: number, from: number, to: number, sight = true): PropSolid => ({ bar: [x1, z1, x2, z2, thick], from, to, sight })

/** A ring of `n` bars round the middle, `r` out, but for those left open. */
const ring = (r: number, n: number, thick: number, from: number, to: number, open: readonly number[] = [], sight = true): PropSolid[] => Array.from({ length: n }, (_, i) => i).filter((i) => !open.includes(i)).map((i) => {
  // Bar 0 has its middle on +z.
  const p = (k: number): readonly [number, number] => [exact.sin(((k - 0.5) * 2 * Math.PI) / n) * r, exact.cos(((k - 0.5) * 2 * Math.PI) / n) * r]
  return bar(...p(i), ...p(i + 1), thick, from, to, sight)
})

export const PROPS: Readonly<Record<PropName, readonly PropSolid[]>> = {
  /** A round table on one leg, its four stools round it (they are kicked aside: only the table stops you). */
  table: [disc(0, 0, 0.62, 0, 0.78, false)],
  /** The same thrown on its side: its top a shield a crouching person hides behind. */
  tableOver: [bar(-0.5, 0, 0.5, 0, 0.3, 0, 1.25)],
  bench: [bar(-0.8, 0, 0.8, 0, 0.5, 0, 0.5, false)],
  /** A market stall: its counter low cover, its back open, its awning overhead. */
  stall: [bar(-1.3, 0.55, 1.3, 0.55, 0.5, 0, 1.15), bar(-1.45, -0.7, -1.45, 0.55, 0.2, 0, 1.15), bar(1.45, -0.7, 1.45, 0.55, 0.2, 0, 1.15)],
  bin: [disc(0, 0, 0.34, 0, 1.05)],
  /** A carousel's animal on its pole. */
  mount: [bar(0, -0.55, 0, 0.55, 0.6, 0, 1.45)],
  /** A long-neck's bones on their plinth. */
  skeleton: [bar(0, -5.4, 0, 5.4, 3, 0, 0.95)],
  /** Steel shelving full of feed bins, open between its boards low down. */
  rack: [bar(-0.85, 0, 0.85, 0, 0.6, 0, 1.95)],
  /** The keepers' trolley. */
  cart: [bar(-0.75, 0, 0.75, 0, 0.9, 0, 1.1)],
  /** A carrying cage, a man's height, barred. */
  cage: [bar(-0.6, 0, 0.6, 0, 1.3, 0, 1.75)],
  urn: [disc(0, 0, 0.75, 0, 1.2)],
  turnstile: [bar(-0.5, 0, 0.5, 0, 0.5, 0, 1.1)],
  lampPost: [disc(0, 0, 0.14, 0, 4.4, false)],
  vending: [bar(-0.25, 0, 0.25, 0, 0.8, 0, 1.95)],
  /** A steel crowd barrier: seen through. */
  barrier: [bar(-1.1, 0, 1.1, 0, 0.12, 0, 1.1, false)],
  // ---- the hearts' (src/core/data/houses/hearts)
  /** A park jeep, its nose to +z: its bonnet is a crouching person's cover, its cab a standing one's. */
  jeep: [bar(0, -1.55, 0, 1.55, 1.75, 0, 1.2), bar(0, -0.9, 0, 0.3, 1.6, 1.2, 1.9, false)],
  /** One up on its lift: one lies under it. */
  jeepUp: [bar(0, -1.55, 0, 1.55, 1.75, 1.4, 3.1), disc(-1.5, 0, 0.16, 0, 3.4), disc(1.5, 0, 0.16, 0, 3.4)],
  pump: [disc(0, 0, 0.42, 0, 2.1)],
  /** A saddle for something the size of a car, on its trestle. */
  saddleBig: [bar(0, -0.7, 0, 0.7, 1.5, 0, 1.75)],
  saddle: [bar(-0.4, 0, 0.4, 0, 0.6, 0, 1.15)],
  /** A settle with a high back: its back (-z) is what one hides behind. */
  sofa: [bar(-1.1, -0.34, 1.1, -0.34, 0.3, 0, 1.2), bar(-1.1, 0.14, 1.1, 0.14, 0.7, 0, 0.55, false)],
  /** A porter's cart, its hoop over the cases on it. */
  porter: [bar(-0.55, 0, 0.55, 0, 0.75, 0, 1.25)],
  /** Two seats side by side across z, their backs to a man's chest. */
  seats: [bar(-0.12, -0.32, -0.12, 0.32, 0.4, 0, 1.2)],
  wardrobe: [bar(-0.55, 0, 0.55, 0, 0.7, 0, 2.1)],
  bath: [bar(-0.6, 0, 0.6, 0, 0.8, 0, 0.6, false)],
  gunRack: [bar(-1.15, 0, 1.15, 0, 0.6, 0, 1.7)],
  /** Hung by its feet from the rail over it, clear of the floor by a hand. */
  carcass: [disc(0, 0, 0.42, 0.3, 2.5)],
  lounger: [bar(-0.8, 0, 0.8, 0, 0.6, 0, 0.42, false), bar(0.55, 0, 0.8, 0, 0.5, 0, 0.72, false)],
  palm: [disc(0, 0, 0.24, 0, 7)],
  mounting: [bar(-0.6, 0, 0.6, 0, 0.8, 0, 1.2)],
  /** Tyres in a stack. */
  wheels: [disc(0, 0, 0.55, 0, 1.3)],
  /** Come down on its chain; some of its lights still burn. */
  chandelier: [disc(0, 0, 1.15, 0, 0.7, false)],
  /** A shutter of bars and slats let down to a crawl over the ground: its bottom is its base. */
  grille: [bar(-2.5, 0, 2.5, 0, 0.16, 0, 3.1)],
  stove: [bar(-0.4, 0, 0.4, 0, 0.8, 0, 1.15)],
  /** A stand of horns, where coats hung. */
  antlerTree: [disc(0, 0, 0.3, 0, 2, false)],
  /** A table as long as a party at its food, its benches kicked back. */
  longTable: [bar(-2.6, 0, 2.6, 0, 1, 0, 0.82, false)],
  /** The river boat hauled out on its cradle. */
  ferry: [bar(-2.6, 0, 2.6, 0, 1.9, 0, 1.5)],
  // ---- the hatchery's (hearts/hatchery.ts)
  /** A nest as wide as a room, its straw to a man's chest, open toward +z; three eggs in it, and room between them for one who crouches. */
  nest: [...ring(3.9, 10, 0.9, 0, 1.25, [0]), disc(-1.5, -1.1, 0.62, 0, 1.55), disc(1.3, -1.7, 0.62, 0, 1.55), disc(1.7, 0.7, 0.62, 0, 1.3)],
  /** A round table on a skirted foot, one great egg on its straw. */
  eggTable: [disc(0, 0, 2.2, 0, 1.2), disc(0, 0, 0.75, 1.2, 2.9)],
  /** The sleeping hut: half an eggshell over straw, its round door toward +z a crawl high. */
  hut: [...ring(3.3, 10, 0.3, 0, 2.5, [0]), bar(-1.07, 3.14, 1.07, 3.14, 0.3, 1.3, 2.5), disc(0, 0, 3.3, 2.5, 4.1)],
  /** Higher than a man. */
  ball: [disc(0, 0, 1.05, 0, 2.2)],
  log: [bar(-2.4, 0, 2.4, 0, 1.1, 0, 1.25)],
  bowl: [disc(0, 0, 0.85, 0, 0.7, false)],
  // ---- the cliffs' (hearts/cliffs.ts)
  /** Two rocks leaning together, a cleft under the stone that has wedged between them. */
  crag: [disc(-3.2, -0.8, 4.6, 0, 9.5), disc(6.2, 0.4, 3.4, 0, 6.4), disc(2.1, -0.4, 2.3, 1.3, 3.2)],
  /** The rock a mast stands on, its pole over it. */
  cragMast: [disc(0, 0, 5.4, 0, 7), disc(0, 0, 0.8, 7, 24)],
  nestRock: [disc(0, 0, 1.5, 0, 1.15)],
  /** What hangs asleep against a wall, folded: its back on z 0. */
  hung: [disc(0, 0.35, 0.4, 0.4, 2.3, false)],
  /** The guests' glass on its stand. */
  spyglass: [disc(0, 0, 0.2, 0, 1.3, false)],
}
