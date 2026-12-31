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
  hand: { drops: 0.12, up: 0.9, gone: 1.45 },
  /**
   * The coordinating session's, 2026-12-27, on the pictures of the shutters: under a tyrannosaur one looked up into holes between its throat, its jaw and its foot; the picture to end on is the row of teeth with the eye
   * over it. So there it comes down on him no farther than that (TakenView.teeth): from `from` seconds on it is so much slower.
   */
  teeth: { from: 1.02, share: 0.13 },
} as const

/**
 * How each comes over him. `stands`: how far from his eye its hips are, toward his feet. `path`: where the eye it looks with (or the middle
 * between both) is, from his own: toward his feet, up, and to its side; `bend` 0 upright to 1 down on him; `face` 0 with one eye on him,
 * its head laid over as a bird's, to 1 both eyes and its mouth; `gape` its mouth; `cock` its head tilted about its look, radians.
 */
export interface OverAt { readonly t: number; readonly out: number; readonly up: number; readonly side: number; readonly bend: number; readonly face: number; readonly gape: number; readonly cock: number }
export interface OverHim { readonly stands: number; readonly from: number; readonly path: readonly OverAt[] }

export const OVER_HIM = {
  /** So far round from over his feet its own feet are, radians: while it has one eye on him, and with both. */
  round: [0.6, 0.2],
  /** One of a pack: low, near, in no hurry; it looks him over with one eye, as in the first room, and then with its mouth. */
  pack: {
    stands: 1.42,
    from: 0.3,
    path: [
      { t: 0.3, out: 1.05, up: 1.2, side: 0.3, bend: 0.2, face: 0.5, gape: 0, cock: 0 },
      { t: 0.84, out: 0.34, up: 0.58, side: 0.05, bend: 0.8, face: 0, gape: 0, cock: 0 },
      { t: 1.16, out: 0.3, up: 0.47, side: 0.03, bend: 0.9, face: 0, gape: 0.07, cock: 0.3 },
      { t: 1.44, out: 0.27, up: 0.4, side: 0.02, bend: 0.95, face: 0, gape: 0.17, cock: 0.3 },
      { t: 1.68, out: 0.5, up: 0.72, side: 0, bend: 0.8, face: 1, gape: 0.5, cock: 0.1 },
      { t: 2, out: 0.14, up: 0.2, side: 0, bend: 1, face: 1, gape: 1.05, cock: 0 },
    ],
  },
  /** The frilled one: from high up and from the side, its two blades and its collar against the sky; it takes its time, turns both eyes on him, draws back with its mouth open, and is on him. */
  frill: {
    stands: 1.9,
    from: 0.3,
    path: [
      { t: 0.3, out: 1, up: 1.75, side: 0.5, bend: 0, face: 0.5, gape: 0, cock: 0 },
      { t: 0.86, out: 0.62, up: 1.08, side: 0.2, bend: 0.5, face: 0.28, gape: 0.03, cock: 0 },
      { t: 1.2, out: 0.5, up: 0.86, side: 0.14, bend: 0.65, face: 0.24, gape: 0.14, cock: 0.22 },
      { t: 1.46, out: 0.52, up: 0.86, side: 0.04, bend: 0.7, face: 1, gape: 0.16, cock: 0.12 },
      { t: 1.7, out: 0.6, up: 0.96, side: 0, bend: 0.65, face: 1, gape: 0.5, cock: 0 },
      { t: 2, out: 0.16, up: 0.22, side: 0, bend: 1, face: 1, gape: 0.8, cock: 0 },
    ],
  },
} as const satisfies Readonly<Record<'pack' | 'frill', OverHim>> & { readonly round: readonly [number, number] }

/**
 * A great one shoves him over and a foot comes down. Over time: how high the foot is (0 on him to 1 as high as it goes), how far out over him it has
 * come from where it stood, how far the forequarters are up, and how far its hips are from his eye, toward his feet, as shares between the kind's
 * `far` and `near`: it comes down with all of it. `lift`: as high as the foot goes; `rears`: how steep four legs' back goes; `head`: how far before its hips and how high
 * its face is, which is what he sees of it first; by the kind.
 */
export const FOOT_ON_HIM = {
  kinds: {
    tyrannosaurus: { far: 6.3, near: 1.7, lift: 2.1, rears: 0, head: [3.3, 3.7] },
    triceratops: { far: 5.1, near: 1.45, lift: 1.35, rears: 0.55, head: [2.9, 1.5] },
    stegosaurus: { far: 5.2, near: 1.6, lift: 1.15, rears: 0.55, head: [3.3, 1.5] },
    diplodocus: { far: 5.4, near: 2.3, lift: 1.9, rears: 0.36, head: [2.6, 3] },
  },
  /** Of him that the foot comes down on: from his eye toward his feet. */
  onto: 0.05,
  path: [
    { t: 0.3, up: 0, out: 0, near: 0, rears: 0 },
    { t: 0.8, up: 0.02, out: 0, near: 0.08, rears: 0.06 },
    { t: 1.35, up: 1, out: 0.9, near: 0.62, rears: 1 },
    { t: 1.62, up: 1, out: 1, near: 0.7, rears: 0.92 },
    { t: 2, up: 0, out: 1, near: 1, rears: 0 },
  ],
} as const

/**
 * What he hears of it, seconds from the blow, over a world that has gone dull (`dull`, a share of its loudness) and at the black is gone, until he
 * wakes (`backSeconds`): his own fall at once (player.thrown), then the one over him, near; and last the sound it is black on, whose bite falls as WAKE.holdSeconds ends.
 */
export const TAKEN_HEARD = {
  dull: 0.32,
  backSeconds: 1.4,
  /** The bite is this far into its own sound (sound.ts playerDie.gaspSeconds). */
  biteAfter: 0.3,
  over: {
    pack: [{ sound: 'animal.sniff', at: 0.7, volume: 1.5 }, { sound: 'animal.breath', at: 1.05, volume: 1.6 }, { sound: 'animal.contact', at: 1.32, volume: 0.9 }],
    frill: [{ sound: 'animal.breath', at: 0.6, volume: 1.5 }, { sound: 'animal.contact', at: 1.1, volume: 1.2 }, { sound: 'animal.near', at: 1.5, volume: 1.1 }],
    great: [{ sound: 'felt.breath', at: 0.45, volume: 1 }, { sound: 'felt.tread', at: 0.95, volume: 0.7 }, { sound: 'felt.tread', at: 1.98, volume: 1.6 }],
  },
} as const
