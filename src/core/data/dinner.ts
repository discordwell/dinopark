/**
 * R435 (the coordinating session, 2026-12-27; playtest day-6, 633: "a trolley with a leg and a row of ribs: Dimple's dinner, which nobody had brought her. Tried to take it, no"): the dinner of the large hunter that is out.
 * By day a keeper brings each her feed at an hour (RUN_KEEPERS.rounds, running.ts); this one stands in the tunnel to her pen, where it was left. He can take it on: his hands on its bar it rolls, heavy, one wheel
 * squeaking, to the lift in the ladder's room; a lever, and it goes up through the trap beside the hatch. She smells it wherever she is, goes over him to her own pen and eats, and is nowhere else meanwhile. Fed, she is slower
 * to make up her mind about him for the rest of that night. Nobody asks for it, nothing points to it.
 * The rules are src/core/breach/dinner.ts, what is seen and heard of it src/core/view/dinnerView.ts. Metres and seconds; every number a [guess].
 */
export const DINNER = {
  /** A tunnel shorter than `least` has none; it stands `before` the ladder, or as far down as a share of the tunnel, and so far past a corner. */
  least: 14, before: 34, share: 0.45, corner: 4,
  /** Off the tunnel's middle, on the side away from the trolley's rails (data/trolley.ts): by the wall as it was left, rolling, and on the lift in the ladder's room; how far it rolls from the wall to its line. */
  off: { wall: 1.12, rolls: 0.74, lift: 1.42 }, fromWall: 1.4,
  /** 2026-12-31: in the last stretch of his own tunnel to her pen, which is narrower than a hall's passage and has no ladder's room: its lift by the wall, and the lever on the other wall across from it; its middle no nearer to a grate than `clear`, moved back from under the middle of the pen's last square by one of `back`. */
  his: { lift: 0.93, lever: { along: 0, off: -1.32 }, clear: 3.6, back: [0, 2, 4, 6] },
  /** Over all; the bar behind it, how high, and half of it. */
  body: { long: 2.3, wide: 0.52, deck: 0.46, bar: { back: 1.24, y: 1.1, half: 0.2 } },
  /** He leans on it with his arms out: so far behind its bar he walks, and so far lower his eye is, that he has his hands before him (as on the trolley, data/trolley.ts `lean`). */
  lean: { back: 0.72, down: 0.2 },
  /** From so far off its edge he gets hold of it, wherever he stands by it, and is round at its bar in so many seconds. */
  reach: 1.15, takes: 0.8,
  /** How fast it goes at the most, gathers way under him, and stands when he lets it be. */
  pace: { most: 1.35, gathers: 0.6, stops: 1.8 },
  /** Once round of the wheel that squeaks, metres; and how far it is heard over the ground, once in so many seconds. */
  squeaks: 1.16, heard: 18, hears: 2.4,
  /** The lift: its middle so far past the ladder; half of its platform; the lever on its post, and how long that is held; how long it goes up, and how high over the tunnel's floor it is out of sight. */
  lift: { past: 0.72, half: { long: 1.32, wide: 0.5 }, lever: { along: -1.18, off: 0.78, y: 1.28 }, pull: 1.1, rises: 6.5, high: 3.4 },
  /**
   * She has the smell of it so long after it is up; she stands so far off it, her head over it; walks there from no farther than `walks`, or is set down that near, unseen, he being under the ground or `unseen` from her; and eats so long.
   * At it she sees him no farther than `sees`.
   */
  her: { smells: 1.4, stands: 4.6, walks: 70, from: [54, 46, 62, 38], unseen: 44, eats: 95, sees: 6 },
  /** Fed for so many seconds of it she is fed: she stands and looks at him so long before she comes, for the rest of the night, and going by minds him no farther than this share. */
  fed: { after: 25, looks: 6, sees: 0.6 },
} as const
