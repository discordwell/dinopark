/**
 * R385 (2026-12-26; playtest far-7, his first death: "the picture of my last second stays frozen 1.5 s ... A plain dying: no picture of the
 * animal ... Weak."): what takes him is seen. The blow throws him on his back, what did it comes over him in its own way, bends, and it is
 * black on the sound of it. Alive nothing but his hand moves his eye (R143). Lengths are metres, times seconds from the blow; all of it is
 * over in WAKE.holdSeconds. Undo: `TAKEN.on` false (the last picture held still, as R143 had it).
 */
export const TAKEN = {
  on: true,
  /** He lies on his back: his eye over the ground, and how far the blow throws his head from where he stood. */
  lies: { eye: 0.26, thrown: 1.05, great: 1.5, least: 0.25, radius: 0.24, tall: 0.5 },
  /** From the blow until his back is on the ground; what his head does there: a knock up again, and how far over it rolls (radians). */
  fall: { seconds: 0.38, knock: 0.05, knockSeconds: 0.22, roll: 0.16 },
  /** As he goes over he sees the sky: his look is this steep at `at`, and comes down from there to what stands over him by `by`. */
  sky: { pitch: 1.32, at: 0.3, by: 0.86 },
  /** In the seat of a jeep he is thrown across it, no farther than there is room. */
  seat: { down: 0.34, aside: 0.32 },
  /** The gun is out of his hand by now; his empty one comes up against it from here, and is no use. */
  hand: { drops: 0.12, up: 0.95, gone: 1.72 },
} as const

/**
 * How each comes over him. `stands`: how far from his eye its hips are, toward his feet. `path`: where the eye it looks with (or the middle
 * between both) is, from his own: toward his feet, up, and to its side; `bend` 0 upright to 1 down on him; `face` 0 with one eye on him,
 * its head laid over as a bird's, to 1 both eyes and its mouth; `gape` its mouth; `cock` its head tilted about its look, radians.
 */
export interface OverAt { readonly t: number; readonly out: number; readonly up: number; readonly side: number; readonly bend: number; readonly face: number; readonly gape: number; readonly cock: number }
export interface OverHim { readonly stands: number; readonly from: number; readonly path: readonly OverAt[] }

export const OVER_HIM = {
  /** One of a pack: low, near, in no hurry; it looks him over with one eye, as in the first room, and then with its mouth. */
  pack: {
    stands: 1.42,
    from: 0.3,
    path: [
      { t: 0.3, out: 1.05, up: 1.2, side: 0.3, bend: 0.2, face: 0.5, gape: 0, cock: 0 },
      { t: 0.84, out: 0.34, up: 0.58, side: 0.05, bend: 0.8, face: 0, gape: 0, cock: 0 },
      { t: 1.16, out: 0.3, up: 0.47, side: 0.03, bend: 0.9, face: 0, gape: 0.03, cock: 0.3 },
      { t: 1.44, out: 0.27, up: 0.4, side: 0.02, bend: 0.95, face: 0, gape: 0.03, cock: 0.3 },
      { t: 1.68, out: 0.5, up: 0.72, side: 0, bend: 0.8, face: 1, gape: 0.5, cock: 0.1 },
      { t: 2, out: 0.14, up: 0.2, side: 0, bend: 1, face: 1, gape: 1.05, cock: 0 },
    ],
  },
  /** The frilled one: from high up, both eyes on him, its blades against the sky; it comes down slowly, stops, and is on him. */
  frill: {
    stands: 1.95,
    from: 0.3,
    path: [
      { t: 0.3, out: 1.2, up: 2.1, side: 0.2, bend: 0, face: 1, gape: 0, cock: 0 },
      { t: 0.95, out: 0.62, up: 1.42, side: 0.05, bend: 0.45, face: 1, gape: 0.04, cock: 0 },
      { t: 1.3, out: 0.5, up: 1.12, side: 0, bend: 0.65, face: 1, gape: 0.12, cock: 0.26 },
      { t: 1.6, out: 0.48, up: 1.04, side: 0, bend: 0.7, face: 1, gape: 0.3, cock: 0.3 },
      { t: 2, out: 0.16, up: 0.24, side: 0, bend: 1, face: 1, gape: 1.1, cock: 0 },
    ],
  },
} as const satisfies Readonly<Record<string, OverHim>>

/**
 * A great one shoves him over and a foot comes down. `stands` as above, by its kind, to its hips; `foot`: which of its feet (as its rig counts
 * them); its lift, 0 on him to 1 as high as it takes it, over time.
 */
export const FOOT_ON_HIM = {
  stands: { tyrannosaurus: 0.9, triceratops: 2.1, stegosaurus: 2.1, diplodocus: 3 },
  /** Of him that the foot comes down on: from his eye toward his feet. */
  onto: 0.05,
  lift: [
    { t: 0.35, up: 0 },
    { t: 0.55, up: 0.1 },
    { t: 1.15, up: 1 },
    { t: 1.5, up: 0.96 },
    { t: 2, up: 0 },
  ],
} as const

/** What he hears of it: his own fall at once; its breath over him; and at the end the sound it is black on. */
export const TAKEN_HEARD = {
  /** The breath of the kind over him, from here. */
  breathAt: 0.66,
} as const
