/** Every number of the front seat of his own coaster by night (R438; src/core/breach/seat.ts, src/core/view/seatView.ts). Metres and seconds; each a [guess] tried by riding. */
export const SEAT_NIGHT = {
  /** The bell, from the lever's coming home to the brake's letting go: long enough to go to the front car and over its gate, and to think better of it. One ring of it after another, every so often. */
  rings: 10,
  ringEvery: 1.25,
  /** Over the low gate and down into the seat; the bar down over his knees; from its click to the brake's letting go; and up and over again. */
  in: 0.95,
  bar: 0.45,
  leaves: 1.7,
  out: 0.85,
  /** How high he lifts himself over the gate. */
  over: 0.4,
  /** Home, the bar stays shut so long: he sees what is on the platform before he can stand up. */
  opens: 1.6,
  /** His hand goes out to the front car from so near, and he comes out again so far from the rails' middle. */
  reach: 1.5,
  lands: 2.25,
  /** His eyes over the rails and behind the front car's middle; and the share of the rails' lean his head goes along with, as by day (game/areas/rideSeat.ts). */
  eye: { up: 1.22, back: 0.12, rolls: 0.5 },
  /** The rattle of the rails at `v` metres a second: metres, and radians up and down. */
  rattle: { m: 0.009, turn: 0.0028, v: 18 },
  /** The bar over his knees, in the car's own frame: shut, and up; what it turns about; and how far from the middle each hand holds it. */
  barAt: { y: 0.8, z: 0.42, hand: 0.23, up: { y: 1.05, z: 0.74 }, hinge: { y: 0.45, z: 0.95 }, turns: 0.651 },
  /** Its brakes take hold of it so long before it stands. */
  brakes: 1.9,
  /** The sky lights up so long before the largest fall begins, where that is one of so many metres. */
  sky: { before: 4.2, falls: 4 },
  /** At its head nothing is heard for so long, and so much of the rest is left before it. */
  still: { seconds: 1.05, fades: 0.35 },
  /** The trains behind his follow it round, one so long after the other. */
  follows: 14,
} as const
