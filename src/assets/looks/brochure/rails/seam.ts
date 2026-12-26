/**
 * R384: the keepers' trolley and its rails in the long tunnels (src/core/data/trolley.ts has what it does). Metres. A tunnel's bay lies along local X and is
 * 4 long, 3.2 wide and 3 high (assets/keeper.tunnel.ts), its floor at y 0. All of this lies about the rails' own middle line, which runs along X at z 0;
 * who lays it puts it to one side of the tunnel. The trolley goes toward +X: he stands behind it, on its footboard, and looks along +X over it. To ride it back the
 * other way he swings its bar over to the other end: so its body is the same turned half round, with a board and a lantern's place at either end, and the bar is a piece of its own.
 */
import type { Cut, Press } from '../ink.ts'

export const RAILS = {
  /** Between the rails' inner faces; their top over the floor; how wide a sleeper is. */
  gauge: 0.6, top: 0.07, sleeper: 0.96,
  /** The turn at a right-angled corner: the rails come in along +X to x -radius, z 0, and leave along +Z at x 0, z radius. */
  radius: 1.25,
} as const

export const TROLLEY_BODY = {
  /** Over all, along and across; its deck's top; its wheels: where their axles are along it, and their radius. */
  long: 1.7, wide: 0.92, deck: 0.42, axles: [-0.48, 0.48], wheel: 0.16,
  /** The bar his hands are on: across it, here, on a frame that turns about Z on a hinge at the middle of the deck; and the board he stands on, behind it (one at either end). */
  bar: { x: -0.62, y: 1.06, half: 0.36 },
  hinge: { x: 0, y: 0.44 },
  board: { x: -1.02, y: 0.2 },
  /** Its lantern, before it, and the other, dark, at the other end: at -x and -z. */
  lantern: { x: 0.8, y: 0.86, z: 0.2 },
} as const

export interface RailsHand {
  /** Four metres of straight rails, from x -2 to 2: at most 60 triangles. */
  readonly rails: (m: Cut) => void
  /** The rails' quarter turn (RAILS.radius): at most 120. */
  readonly bend: (m: Cut) => void
  /** Where they end: a buffer at x 0 that a trolley coming along +X runs up against, all of it at x 0 to 0.5: at most 160. */
  readonly stop: (m: Cut) => void
  /** The trolley without its bar, its wheels and its light, the same turned half round about Y (its paint may differ): at most 620. */
  readonly body: (m: Cut) => void
  /** The bar and the frame it is on, about its hinge (TROLLEY_BODY.hinge at 0, 0, 0), as it stands with the bar toward -X: at most 160. It goes over from one end to the other, so nothing of it is lower than the hinge. */
  readonly bar: (m: Cut) => void
  /** One axle with its two wheels, about its own middle, turning about Z: at most 160. */
  readonly axle: (m: Cut) => void
  /** The lantern's glass, about its own middle, where it burns. */
  readonly flame: (m: Cut) => void
  /** What has come down across the rails, about their middle, no higher than 0.7 and no longer along X than 1.2: seen from ten metres by a lantern it could be somebody lying there; from three it is sacks. At most 260. */
  readonly sacks: (m: Cut) => void
  readonly press?: Press
}
