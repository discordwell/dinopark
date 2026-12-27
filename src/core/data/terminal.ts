/**
 * The terminal of a keepers' hall (R447). The owner, 2026-12-27: "We don't need a big, obvious crank; it doesn't fit the setting. It should be a button you press and you'll reach behind a terminal and rip out some
 * wiring, disconnecting the sensor. I like the scene with the eggs where the character keeps glancing back over their shoulder."
 *
 * One press of E: his hand goes round behind the casing, feels about, and pulls three times; at the third the wires come out, and what this sensor held of the town's gate is let go of. Meanwhile his head goes round
 * over his shoulder by itself, twice, and whoever moves his mouse has it for himself. E again, a step back, or the map, and he lets go: what he had drawn out slides back.
 *
 * Over the hall a mast carries the sensor's horns. They drone over the pens, low, for as long as it says that something is loose, and what lives there has grown used to it. At each pull they bark; then they are
 * still, and that is what it comes to. Every number a [guess] that may be turned, seconds and metres.
 */
export const TERMINAL = {
  /** From where he stands before it: he is worked for so long, and the wires give at each of these; at the last they are out. */
  seconds: 9.4,
  pulls: [4.3, 6.9, 9.4] as readonly number[],
  /** His fingers are heard on what is back there at each of these. */
  feels: [0.8, 1.6, 2.4, 3.3, 5.1, 5.9, 7.7, 8.5] as readonly number[],
  /** Let go of, what he had drawn out goes back so many times as fast. */
  slides: 4,
  /**
   * When his head goes round by itself, of the seconds above: from, and till when it is behind him; between them it is on the glass. `turn`: how far round, radians, over the shoulder of his free side.
   * `quick` a second it closes on where it goes, and never faster than `most` radians a second. He has moved the mouse: it is his for `his` seconds.
   */
  looks: { back: [[0.8, 2.9], [4.7, 7]] as readonly (readonly [from: number, till: number])[], turn: 2.75, quick: 3.6, most: 2.6, his: 2.2, /** On the glass, and the gap beside it: this far round to its left, and down. */ aside: 0.1, down: -0.21, /** The wires out, on the little gate to its right, where a slat falls: so far round, and from when till when after it, unless he does anything at all. */ gate: { aside: -0.52, down: -0.02, from: 0.5, till: 2.7 } },
  /**
   * His eyes are used to the glass (the coordinating session's word on the trial, 2026-12-27: looking over the shoulder means looking into the dark; and when the screen goes black, for a second or two there is only what the hall has): as he
   * works at it, `from` seconds on, what he makes out without a lamp is `eyes` of what it was, and the light with no lamp to it `air`. The glass dark, it stays so for `stays` seconds and comes back in `back`.
   */
  dark: { from: 1.2, eyes: 0.22, air: 0.5, stays: 1.7, back: 2.6 },
  /** Where he stands to it, off its wall and along it (to its right); from so near that place his hand is behind it; and no longer on his way there than so many seconds. */
  stands: { offWall: 1.62, aside: 0, near: 0.3, within: 2.5, pace: 0.7 },
  /** A step to one side lets go of it as well, once his hand has been out so long: he may have come up aslant. */
  asideAfter: 0.5,
  /** What it does over the ground: how far off the pairs that walk there come to the mast for each bark of its horns; and how long what lives in its pens stands over a hatch, no two of a hall alike. */
  earshotMetres: 96,
  /** 2026-12-24 (far-3: "they never leave"): each its own time after the last of it, and goes: one heard overhead is worth a wait, and never a long one. */
  hatchSeconds: [26, 62] as readonly [number, number],
  /**
   * The wires out: the picture folds in on itself in `folds`; a relay falls somewhere in the wall after `relay`, and at `slat` the slat with this place's name on it, on the little gate beside the glass: soon enough that he
   * still stands before it. It strains by `strains` of its way while he pulls, and springs apart in `springs`. From `still` on nothing more is heard of it.
   */
  folds: 0.32,
  relay: 0.75,
  slat: 1.5,
  strains: 0.08,
  springs: 0.3,
  still: 2.2,
  /** Who lets go of it with the wires half out tells himself what it wants, not oftener than this. */
  bidEvery: 20,
} as const
