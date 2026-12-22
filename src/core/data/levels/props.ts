/**
 * Round eleven, the built world: what of each prop is solid, in its own frame (local +Z its front), each a disc or a bar
 * with an underside and a top. The look draws each to these sizes (src/assets/looks/brochure/built/props.ts).
 */
import type { PropName } from '../../../contract/levels.ts'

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
  /** The river boat hauled out on its cradle. */
  ferry: [bar(-2.6, 0, 2.6, 0, 1.9, 0, 1.5)],
}
