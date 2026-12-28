/**
 * R418 (playtest far-10, 2026-12-27: the first lid "giant feet pass between me and the letters THE ROAD: among the best three"; the third "empty pen, nothing happens: a set-up without a pay-off, MINDED"): whoever
 * lifts a hatch's lid a hand's breadth and looks out sees one thing worth it within ten seconds, on the side he looks to. What lives there is that thing, where it is about; where nothing is, one of these, each
 * once in a night (src/core/breach/underLid.ts, src/core/view/lidView.ts). Nobody in them knows of him but the small one, and none does anything to him. Metres and seconds; every number a [guess].
 */
export type LidSight =
  /** A small one trots up, and is heard for two seconds before it is there: a guest. It stops, comes on, puts its nose in at the gap, sneezes, and is gone. */
  | 'nose'
  /** A play ball rolls out of the dark up to the lid and touches it. Nobody comes; whose it is is not said. */
  | 'ball'
  /** A large one goes by far off against the sky with its young one behind it. It stops till the small one is by it, and they go on. */
  | 'crest'
  /** A man's lamp, far off, goes along at a walk, stops, turns this way, and goes out. */
  | 'lamp'
  /** The pen's own is away: its lamp burns over the straw, steam goes up from the hollow it lay in, and stops. */
  | 'warm'
  /** The pen's own has broken out: lightning stands over the fence it went through, and then it calls, from where it is by now. */
  | 'torn'
  /** The last of the night's sensors is out, and nobody comes: lightning over a pen's keepers' gate, drawn open. */
  | 'open'

export const LID_SIGHTS: readonly LidSight[] = ['nose', 'ball', 'crest', 'lamp', 'warm', 'torn', 'open']

export const LIDS = {
  /** It begins so long after his eye is at the gap; where nothing fits the side he looks to, that is asked again every so often, for so long. */
  begins: 1, again: 0.5, tries: 7,
  /** What lives there is enough by itself: alive in plain sight, so near on whatever side, or so near within so many degrees of where he looks. */
  alive: { near: 8, ahead: 15, degrees: 42 },
  /** Tried so far to either side of his look, radians, in this order. */
  aside: [0, 0.18, -0.18, 0.36, -0.36, 0.54, -0.54],
  /** After so long of nothing that fits there, farther round too. */
  round: { after: 2, aside: Array.from({ length: 20 }, (_, i) => (i % 2 === 0 ? 1 : -1) * (0.72 + 0.26 * Math.floor(i / 2))) },
  /** No longer than this, any of them. */
  most: 14,
  /** Those in which something lives: none of them after the last of the night's sensors. */
  lives: ['nose', 'crest'] as readonly LidSight[],
  nose: {
    /** Heard from there while it is not seen yet, and then comes on so fast; stands so far off, and so long; comes up to the lid; its nose is in the gap; and off it goes. */
    from: 10.5, heard: 2, runs: 4.4, stands: 2.7, looks: 1.1, comes: 1.5, close: 0.78, sniffs: 1.7, pace: 6.2, gone: 13, /** A sound of its feet every so often. */ feet: 0.36, /** The way it goes off, from the way it came. */ aside: 0.5,
  },
  ball: { from: 7.5, seconds: 6.2, close: 0.86, radius: 0.36, /** It bends so far off the straight way as it comes. */ bends: 0.9, /** The ground no more than so much higher or lower along its way. */ flat: 0.4 },
  /** So far off, the farthest that can be seen from down there: most pens lie sunk, and what goes by shows over their rim. */
  crest: { off: [27, 24, 21, 19], half: 7.5, pace: 2.1, /** The young one so far behind; the large one stops, so much of its way to the right of the middle, till that is so near. */ behind: 5.5, stops: 0.16, near: 2.4, scale: 0.34, high: 2.3, smallHigh: 1, level: [-0.8, 5], /** How far the air opens for them, as for the great one that crosses (felt.ts). */ opens: 0.75,
    /** A storm a long way off lights the sky behind them now and then, without a sound (as SKY.beats): they are black, and so was all that stood behind them (its pictures, 2026-12-27). */
    glows: [[1.2, 0.6, 0.3, 1], [3, 0.8, 0.5, 1.4], [5.1, 0.8, 0.5, 1.5], [7.7, 0.6, 0.3, 1.2]] as readonly (readonly [at: number, how: number, holds: number, gone: number])[] },
  /** Its bed no farther off than that, and nearer to the middle of his look than so much (radians), or, after `round.after`, wherever it is; steam for so long (assets/prop.steam.ts). */
  warm: { metres: 17, aside: 0.6, high: 0.5, seconds: 9.4 },
  /** Lightning, as over the high land (data/chair.ts SKY.beats): how far the air opens for it; thunder and the call so long after it began, and how far off that is heard from at the most. */
  bolt: { /** The gate, or where the fence is down, no farther from the middle of his look than that, or, after `round.after`, wherever it is. */ aside: 1.1, opens: 1, thunder: 0.7, calls: 3.6, called: 34 },
  lamp: { off: [31, 26, 21, 17], half: 4.5, walks: 4.6, stands: 1.3, turns: 0.7, high: 1.25, level: [-1.5, 5], power: 4.5, /** Turned this way it blinds: points of light round it, so far over each other a metre off, from so much of its turn on. Out there the haze leaves nothing but points (its pictures, 2026-12-27). */
    flares: { apart: 0.0104, near: 0.2, wide: 0.65 }, /** With his step it rises and sinks. */ bobs: 0.09, stepsHertz: 1.8 },
} as const
