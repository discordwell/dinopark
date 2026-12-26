/**
 * R381: an area of his that is not one of the night's, met by the road that goes by it (playtest day-3, 249: "the one place of the island I wanted to see at night": its entrance on his map, and nothing on the
 * ground for two minutes of black meadow). Its gate stands where the printed map has it, shut, its letters dead, a post at the road's edge with its name; behind it a piece of its ground and its fence, and
 * whoever of its animals he has done most for comes to the inner side of that. Every number a [guess] that may be turned. Metres and seconds.
 */

/** The gate and the ground behind it, in the gate's own frame: `x` along it, `z` out of its face toward the road. */
export const SHUT_GATE = {
  /** A road goes by an area whose halt lies no farther from it on the map than this, and not so near either end of it, metres of the island. */
  passes: 130, clearIsle: 40,
  /** How far off the road's middle the gate stands, tried in this order; how far along from its place on the map it may be moved, a step at a time. */
  off: [18, 20, 23, 26, 30], step: 8, slides: 10,
  /** Half as wide as its ground is, how deep that is, and where its fence runs, a little behind the gate's front as the gate's own wings do. */
  half: 23, deep: 19, front: -1.18, wing: 12,
  /** Its fence keeps so far off every road, the river, the ends of the road and its fork. */
  clear: { road: 9, river: 7.5, ends: 46, fork: 26, each: 70 },
  /** The post at the road's edge stands so far before it. */
  post: [7, 9, 11, 13, 15],
  /** Half as wide as the way in from the road. */
  drive: 2.6,
} as const

/** The animal behind it. */
export const DEAR = {
  /** He on foot no farther than this from its fence, with nothing after him that he could know of: it calls, once, from where it stands in the dark. */
  calls: 38,
  /** So far behind the fence it waits. */
  waits: 12,
  /** Nearer than this it comes to the fence; it stays so near the place of the fence nearest to him as `along`, and goes along with him past that. */
  comes: 28, along: 3.5,
  /** At what pace it comes and goes, and at a shot, or once something hunts him. */
  pace: { walks: 2.1, runs: 5.5 },
  /** It stands so far inside the fence, from the middle of its body: half its own length and a little. */
  inside: 0.7,
  /** Once it has come, and he is farther than this from the fence, it goes; so does it after as long as this, for it wants nothing. */
  leaves: 31, stays: 150,
  /** While it stands there and he stands within this of the fence, nothing sees him. */
  peace: 9,
  /** It breathes at him so often, and calls low to him as he has stood before it for so long. */
  breathes: 5.5, says: 3.2,
} as const
