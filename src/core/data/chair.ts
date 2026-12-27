/**
 * R402, the high land's own way to its hall (data/waysIn.ts `cable`; the owner, 2026-12-22, of the gondolas one builds by day: "you can use it later, yourself!"): over the pens in a cabin of the
 * cable, from a station near the gate to a wheel that stands over the shaft in the middle of the keepers' hall, and down that shaft into it. His own line where he hung one on the high land, with one
 * or two towers more to the shaft; otherwise the high land's old lift. Laid by breach/liftLine.ts, run by breach/chair.ts. Metres and seconds; every number a [guess] that may be turned.
 */
export const LIFT = {
  /** The line of a night whose player hung none on the high land; no line of his has this number. */
  id: 9000,
  /** The hall's mast stands so far from the middle of the hall, whose shaft is under the last wheel. */
  mastAside: [10, 13] as readonly [number, number],
  /** Its first station: how far off the gate, in a straight line, and where it is best; tried so often. */
  station: { from: 38, to: 135, wants: 70, step: 12, /** Free round its deck and its stair. */ clear: 1.2 },
  /** So long the ride is best, station to shaft; his own line is taken up to `most`. */
  rides: { least: 105, best: [150, 235] as readonly [number, number], most: 520 },
  /** A tower stands no nearer to a station, to the shaft or to another than the first, and no farther than the second; the long span, the one with the dip in it, is so long; a tower is tried every so many metres, with so much free ground round it. */
  spans: { least: 24, most: 160, dips: [70, 140] as readonly [number, number], ownDips: 40, step: 6, free: 2.4 },
  /** What makes one way better than another, in metres of anything else: a pen that is passed over; the dip over a large animal's own ground, or so near it; a tower on a walk; a metre more to walk. */
  worth: { pen: 14, over: 55, beside: 30, besideMetres: 9, onWalk: 7, walk: 0.45, short: 0.9, long: 0.35 },
  /** At the bottom of the dip its floor hangs so high over the ground: higher than a hunter bounds (HEIGHTS.bound.most), and no higher than a great head comes. */
  dipM: 4.9,
  /** The hall lies so much deeper than others do, so that he is a while in the shaft; and how high over its floor that shaft opens (looks/brochure/halls/a-high.ts). */
  deeper: 6,
  opens: 7.8,
  /** The house over the shaft: half of it, its walls, and the pole of the wheel; and its one lamp, in the hall's own frame (data/halls.ts), over the ground. */
  shaft: { half: 2.55, walls: 3.1, thick: 0.16, pole: 0.35, level: 5.5, lamp: { x: 2.3, y: 3.5, z: 2.3 } },
  /** The old lift's cabins and colours, where he hung no line anywhere. */
  old: { cabin: 'chair', cabins: 5, ink: { cabins: 'gold', towers: 'cream', lamps: 'orange' } },
} as const

/** How its cabin runs, by its own weight and the wind: no motor and no horn. */
export const CHAIR = {
  /** The whole way in so many seconds, no slower than the first and no faster than the second. */
  seconds: 56,
  pace: [2.7, 5.6] as readonly [number, number],
  /** Downhill it goes so many times as fast, uphill so many. */
  slope: { down: 1.45, up: 0.85, steep: 0.16 },
  /** How quickly it gathers way, runs out before the dip's bottom and before the shaft, and stops on the brake, metres a second a second. */
  gathers: 0.8,
  runsOut: 0.5,
  brakes: 2.6,
  /** Its brake: seconds of a pull at the first station, where it sits fast; from then on a press. */
  pull: 0.9,
  /** The crank that winds it out of the dip: seconds of winding, and how much slower who is low winds. */
  winds: 7.5,
  quietly: 0.55,
  /** Wound by nobody the wind has it on after so long. */
  waits: 110,
  /** Let down the shaft, metres a second, and up again empty; how high over the hall's floor its own hangs then; how long till he steps off, and how long that takes. */
  lowers: 1.35,
  rises: 2.2,
  over: 0.95,
  opens: 0.9,
  steps: 0.8,
} as const

/** Where his hands find what is worked in it, in the cabin's frame: x toward its door, z the way it goes, over its floor. */
export const CHAIR_HANDS = {
  brake: { x: 0.42, y: 1.02, z: 1.18 },
  lamp: { x: -0.5, y: 1.62, z: 1.2 },
  crank: { x: 0, y: 1.06, z: -1.2 },
} as const
