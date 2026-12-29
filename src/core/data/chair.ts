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
  station: { from: 38, to: 135, /** Where there is no room for one so near. */ farthest: 240, wants: 70, step: 12, /** Free round its deck and its stair. */ clear: 1.2 },
  /** So long the ride is best, station to shaft; his own line is taken up to `most`. */
  rides: { least: 105, /** And where no other can be hung. */ shortest: 75, best: [150, 235] as readonly [number, number], most: 520 },
  /** A tower stands no nearer to a station, to the shaft or to another than the first, and no farther than the second; the long span, the one with the dip in it, is so long; a tower is tried every so many metres, with so much free ground round it. */
  spans: { least: 24, most: 160, dips: [70, 140] as readonly [number, number], shortDips: [36, 160] as readonly [number, number], ownDips: 40, step: 6, free: 2.4 },
  /** Where there is no ground for two towers, a line with one: its station so far off the gate at the most, its ride so long at the least, and its long span, from the station. */
  lone: { to: 420, least: 50, dips: [24, 160] as readonly [number, number] },
  /** What makes one way better than another, in metres of anything else: a pen that is passed over; the dip over a large animal's own ground, or so near it; a tower on a walk; a metre more to walk. */
  worth: { pen: 14, over: 55, beside: 30, besideMetres: 9, /** Less, for a dip over a house, and for each end of it that is a station. */ house: 90, byStation: 18, onWalk: 7, walk: 0.45, short: 0.9, long: 0.35 },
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
  /**
   * 629 (playtest day-6, 2026-12-27: "a counter with a lamp in it", half a minute): at its first station it is seen to hang. Its floor is so far over the deck, and so far with him in it, and it is down to the cable's own height
   * so many metres on its way; he steps up into it.
   */
  floats: { empty: 0.17, laden: 0.11, over: 2.5 },
  /** His feet go round to where one stands at the brake, in the cabin's frame, at this pace, as he takes hold of it from anywhere in there; and how soon the crank's strap is off once it hangs. */
  stands: { x: 0.06, z: 0.62, pace: 2.2 },
  strap: 1.1,
} as const

/**
 * What comes under it while it hangs in the dip, and looks up (breach/underChair.ts): a large animal whose own ground it hangs over or beside, else a pair that has gone along by the sound of its wheels. It `knows` of him, 0 to 1, by what
 * he does, a share a second: that the lamp burns, that he winds (or winds low and slowly), that he stands, that he goes about in it. Dark, low and still it `settles`, and so slowly that he has it standing there and breathing for about half a
 * minute, which is the best of the way; at nothing for `lets` seconds it drops its head and goes, and minds nothing of it for `leaves`, but the crank wound loud. From `warns` on it growls, and `warned` seconds later at the soonest, knowing, it
 * rears up at the side (`draws`: seen and heard) and has its claws or its nose on the edge of the cabin: whoever stands there is raked, and hurt if he was whole; whoever is low has it over him. Nobody is pulled out and nobody dies. The
 * cabin is knocked `shoves` of its way out of the dip by it, so that nobody hangs there for ever. No line and no sign says any of it. (The coordinating session, 2026-12-27: "one that looks up and then stands, breathing, is worth more than one that jumps".)
 */
export const UNDER = {
  /** So near it a pair is under it; and a pen's own ground is near enough for what lives there to come to its fence for it. */
  near: 10, penMetres: 7,
  /** So long it hangs before anything under it looks up. */
  still: 2.2,
  begins: 0.45, back: 0.62,
  lit: 0.13, winds: 0.27, quietly: 0.05, stands: 0.07, moves: 0.1, settles: 0.02,
  warns: 0.6, eases: 0.5, warned: 3, draws: 0.9, after: 0.5, shoves: 0.3, lets: 5, leaves: 45,
  /** How far off its wheels are heard as it goes, and as it runs down into the dip; the crank, loud and low; it hangs, and is not. */
  heard: { goes: 45, down: 130, winds: 45, quietly: 12 },
} as const

/**
 * What this way gives and no other does: he sees the whole area (the coordinating session, 2026-12-27: "he should be able to say afterwards there are two by the pond"). The haze goes back with his height (`up`: metres of his floor over the
 * ground, and what FirstPersonView.over is up there). And lightning, as he comes over the tower before the dip and the one after it, a little (`after`) after something has come under it, and now and then as he goes (`every` seconds at the
 * least): it stands for a full second (`beats`: when, how bright, till when it holds, and gone by), and shows the land as far as `over`, with whoever walks there where he truly is.
 */
export const SKY = { every: 14, after: 1.4, over: 4.6, up: { from: 4, to: 12, over: 1.9 }, beats: [[0, 0.55, 0.05, 0.12], [0.16, 1, 0.95, 1.55]] as readonly (readonly [at: number, how: number, holds: number, gone: number])[] } as const

/** Where his hands find what is worked in it, in the cabin's frame: x toward its door, z the way it goes, over its floor. */
export const CHAIR_HANDS = {
  brake: { x: 0.42, y: 1.02, z: 1.18 },
  lamp: { x: -0.5, y: 1.62, z: 1.2 },
  crank: { x: 0, y: 1.06, z: -1.2 },
} as const
