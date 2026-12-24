// The glass tunnel (R351): what is drawn for it, and the sizes every piece agrees on. Metres, +Y up, a square of the plan is 24 m.
// Where it runs is the rules' (src/core/frontback/tunnel.ts); src/game/builder/tunnelScene.ts works out its places and hands them in,
// so a hand draws ribs, sills, panes and a gateway and decides no place. At night the same pieces stand at half their size, which is a
// person's (src/game/scene/tunnelNight.ts): he walks in it, and what lives there breaks its panes one by one.
import type { BufferGeometry } from 'three'
import type { Cut, V } from '../ink.ts'

export const TUNNEL_ART = {
  /** From its middle to its wall, and from the ground to the crown of its vault. */
  halfM: 6,
  topM: 9.5,
  /** The rails, or a cabin's floor, over the ground. */
  floorM: 1.2,
  /** From one rib to the next. The panes between two ribs, on one side from sill to crown, are one pane to whoever breaks it. */
  ribM: 6,
} as const

/** A place along its middle, on the ground: which way is on, and which way is to the right of it, both level and a metre long. */
export interface TunnelSpot { readonly at: V; readonly ahead: V; readonly right: V; /** Metres the ride is higher here than `floorM`, where it comes in over a walk: the vault goes up with it, its walls still from the ground. */ readonly rise: number }
/** The colours it takes from its ride: its ribs and sills, and what is picked out on them. */
export interface TunnelInks { readonly frame: string; readonly trim: string }

/** How broken a pane is: whole; a star in it; cracked all over; gone, its teeth left in the frame. */
export type Broken = 0 | 1 | 2 | 3
export type Side = 1 | -1

export interface TunnelHand {
  /** All of it that is not glass, along places about 3 m apart, with a rib at each of `ribs`: ribs across it, sills along it, a floor. Nothing inside it over the floor. */
  frame(m: Cut, spots: readonly TunnelSpot[], ribs: readonly TunnelSpot[], ink: TunnelInks): void
  /** Its panes: a skin over the ribs from sill to sill, for a see-through material: `position`, and `color`, one a corner. `gone`: the pane between rib `i` and the next on a side is out. */
  panes(ribs: readonly TunnelSpot[], gone?: (i: number, side: Side) => boolean): BufferGeometry
  /** The gateway in the fence, 4 m deep, `ahead` going in: it stands over the fence and hides where that is cut. An opening 9 m wide and 8 high, and as much higher as the ride comes in (`rise`). */
  gate(m: Cut, spot: TunnelSpot, ink: TunnelInks): void
  /** Its blinds, drawn down inside the panes. */
  blinds(m: Cut, spots: readonly TunnelSpot[], ink: TunnelInks): void
  /** At night, what is seen on and about one broken pane, between ribs `a` and `b` on `side`: its cracks, or its teeth and what lies on the ground under it. Nothing for a whole one. */
  cracks(m: Cut, a: TunnelSpot, b: TunnelSpot, side: Side, broken: Broken, seed: number): void
}
