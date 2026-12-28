/**
 * R377, 2026-12-26 (playtest far-6: after the last sensor "more than three minutes, tunnel and park, with no animal at all, when it should have been the height of the night"): nobody comes to the wheel
 * (SILENCE.nobody), for all that hunts has gone one way, to the town: a tide going out. From the lid to the area's gate, and on the road to the town, he hears them far off, one answering another, each time
 * farther on, and walks over their prints; before the gate one of them stands and looks after the others. Metres and seconds; every number a [guess].
 */
import type { PrintOf } from '../../contract/journey.ts'

export const TIDE = {
  /**
   * What is heard of them. `first`: so long after he has a lid up, or is on the road; then one calls every so often (`gaps`), and is answered after `answers` from so much farther on their way (`on`), or once in
   * `alone` is not. Every `heavy`th that calls is one of the heavy ones, and the ground gives under it. They are `ahead` of where the way goes out as he comes up and go on at `pace`, no farther than `most`; each to its own
   * side of the way (`wide`). From `least` on it is heard as from there and no nearer, at so much of its loudness (`loud`, falling to `loudLast` over `fades`).
   */
  calls: { first: 1.2, gaps: [13, 21], answers: [1.7, 3.1], on: [22, 60], alone: 4, heavy: 3, ahead: 26, pace: 0.7, most: 190, wide: 46, near: 52, far: 165, loud: 3.4, loudLast: 1.9, fades: 260,
    /**
     * 408 (playtest far-8: "The heavy tread always comes with the same far call, always 0.225, wherever I am: after the third time I do not believe it"): the heavy one walks when it walks and calls when it calls: its
     * steps so long before or after its call, two or three of them at its own pace, from where it is, so loud there, and from farther off than `most` not at all.
     */
    treads: { off: [5, 9.5], every: [1.35, 1.75], loud: 2.3, most: 175 } },
  /** On the road they are so far before him, whatever he does, till they leave it; and from so far off the town's gate on he hears no more of them. */
  road: { ahead: 105, pace: 1.1, leaves: 112, still: 104, aside: [9, 20, 33, 48], first: 5 },
  /** How they went over the ground: a trail's prints so many, a stride so long, so far to either hand; `size`: how long a print is, over the drawing's own metre. */
  prints: {
    raptor: { count: 6, stride: 1.12, apart: 0.13, size: 0.36 }, crested: { count: 5, stride: 1.62, apart: 0.24, size: 0.62 }, heavy: { count: 7, stride: 0.98, apart: 0.46, size: 0.58 }, king: { count: 3, stride: 3.1, apart: 0.52, size: 1.05 },
    many: { count: 4, stride: 2.1, apart: 0.35, size: 1 },
  } satisfies Record<PrintOf, { count: number; stride: number; apart: number; size: number }>,
  /** Their trails across his ways: on the last area's, at so many metres from its gate, and the first so far from each lid; on the road so far from its first gate, and one every so often; side by side so far off his line. */
  trails: { fromGate: [17, 28, 40, 53, 67, 83, 101, 121, 143, 167, 193, 221, 251, 283, 317, 353, 391, 431, 473], fromLid: 6, apart: 11, onRoad: [14, 31, 50, 72, 97], roadEvery: 30, aside: [-1.5, 1.4, 2.3, -2.5, 3.4], seen: 30 },
  /**
   * The wire beside the last area's gate: so many bays from so far off its middle, on the side that is open; they went over the first or the second. One of the crested ones, or a raptor, stands there, `stands` metres aside of the way and
   * before the gate, where he sees it soonest and best, with its face to that bay. Within `sees` of it, nothing between, he has it before him; `waits` seconds after that it calls once, long, and goes over the wire after the others, at `goes` metres a second,
   * and `beyond` metres on it is gone. The gate rolls open as he comes: it looks round at that for so long (`gate`).
   */
  wire: { bays: 3, from: 12.6, clear: 1.1 },
  one: { stands: { aside: [8, 10, 12, 14], before: [7, 9.5, 12, 14.5, 17, 20] }, sees: 36, waits: 44, calls: 1.9, goes: 4.6, beyond: 46, gate: 2.6, breath: 14, breathEvery: 4.6 },
  /** What they left lying on the road to the town: what a pair was eating, at so much of the way to where they leave the road; and farther on the park's own toy, that one of them had carried so far. So far beside his line, on so much open ground; the kill has a body. */
  left: { kill: { at: [0.3, 0.36, 0.24, 0.42], room: 1.2, radius: 0.85, high: 0.7, /** Clear of the jeep, whichever side of the road it keeps to. */ aside: [4.5, -4.5, 5.1, -5.1] }, toy: { at: [0.64, 0.7, 0.58, 0.76], room: 0.7, aside: [1.7, -1.7, 2.3, -2.3, 1.1, -1.1] } },
  /** What stands in the pens stands at the end of them that is farthest from the lid, till so long after the sensor is out. */
  pens: 900,
} as const
