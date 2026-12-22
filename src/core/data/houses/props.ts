/**
 * Round eleven, the built world: what of each prop is solid, in its own frame (local +Z its front), each a disc or a bar
 * with an underside and a top. The look draws each to these sizes (src/assets/looks/brochure/built/props.ts).
 */
import type { PropName } from '../../../contract/houses.ts'

export type PropSolid =
  | { readonly disc: readonly [x: number, z: number, r: number]; readonly from: number; readonly to: number; readonly sight: boolean }
  /** A bar from (x1, z1) to (x2, z2), `thick` across, its ends round. */
  | { readonly bar: readonly [x1: number, z1: number, x2: number, z2: number, thick: number]; readonly from: number; readonly to: number; readonly sight: boolean }

const disc = (x: number, z: number, r: number, from: number, to: number, sight = true): PropSolid => ({ disc: [x, z, r], from, to, sight })
const bar = (x1: number, z1: number, x2: number, z2: number, thick: number, from: number, to: number, sight = true): PropSolid => ({ bar: [x1, z1, x2, z2, thick], from, to, sight })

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
  lounger: [bar(-0.8, 0, 0.8, 0, 0.6, 0, 0.42, false)],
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
}
