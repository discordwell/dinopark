/** R384: the keepers' trolley and its rails in numbers, for the rules and for whoever draws them (src/assets/looks/brochure/rails). Metres; it goes toward +X. */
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
