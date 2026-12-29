/**
 * R381: an area of his that is not one of the night's, met by the road that goes by it (playtest day-3, 249: "the one place of the island I wanted to see at night": its entrance on his map, and nothing on the
 * ground for two minutes of black meadow). Its gate stands where the printed map has it, shut, its letters dead, a post at the road's edge with its name; behind it a piece of its ground and its fence, and
 * whoever of its animals he has done most for comes to the inner side of that. Every number a [guess] that may be turned. Metres and seconds.
 */
import type { SpeciesId } from '../../contract/park.ts'

/** The gate and the ground behind it, in the gate's own frame: `x` along it, `z` out of its face toward the road. */
export const SHUT_GATE = {
  /** A road goes by an area whose halt lies no farther from it on the map than this, and not so near either end of it, metres of the island. */
  passes: 130, clearIsle: 40,
  /**
   * One that is `near` (contract/journey.ts ShutArea): how far its fence runs from the gate's middle on the side he comes from, and how far from its place on his map it may stand for that, metres of the island; the first of these there is
   * room for, or it stands nowhere (689: one of five stood 413 m off, three having to share a road). As long as on the other side, 23, the animal had eleven metres of open fence, and he saw the gate's wall (2026-12-28, on the page).
   */
  near: [[38, 60], [31, 90], [23, 120]],
  /** And nowhere on that side is the road farther from its fence than this. */
  beside: 19,
  /** Its own lamp stands so far in from that end of its fence and so far out from the gate's line, less than nothing: behind the fence. Between the road and the fence nothing stands, from so far before that end on. */
  lamp: { in: 6, out: -2.4 }, sees: 14,
  /**
   * Where a small one is behind it (ShutArea.small), which is three metres high and was not to be found in the dark sixteen metres off (the coordinator, 2026-12-28, of the trial): the gate so much nearer to the road, its ground no nearer
   * than `road`, the fence no higher than the rail of the walks (view/dearView.ts), and two lamps on the road's side of that, by which it stops, `by` before each as he comes, and it sets out for the next while he has `lead` metres to go: so
   * the side of it that he sees is lit where it is beside him. They do not reach the middle of the road (LAND.lamp).
   */
  small: { off: [8, 9, 10.5, 12, 14, 16, 18, 20], road: 6.8, lamps: [{ in: 5, out: -0.6 }, { in: 15.5, out: -0.6 }], by: 2.2, lead: 6.5, /** And from the last it goes on with him once he is so far past it. */ past: 1 },
  /** How far off the road's middle the gate stands, tried in this order; how far along from its place on the map it may be moved, a step at a time. */
  off: [18, 20, 23, 26, 30], step: 8, slides: 10,
  /** The same for one that is `near`: closer by, for who goes by does not go up to it. */
  offNear: [12, 14, 16, 18, 20, 23],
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
  /** Since 2026-12-28 it comes once in a night, on the first of its roads from this one on where he passes one of his; in a night of so many zones and more a second time, another one, not before half of it. */
  from: 2, twice: 10,
  /**
   * There he goes by on the road and seldom stops, three metres a second. With the numbers below it set out as he was abreast of it, thirty metres off, and stood behind him while he went on. So it sets out from farther, is at the near end of
   * its fence before him, and goes the length of it beside him, behind the gate too, no faster than `pace` and `lead` metres before where he is, so that it is level with him. It looks after him till he is as far as `leaves`. `shuns`:
   * with nothing that hunts nearer than this to him or to it, whether that has seen him or not.
   */
  by: {
    /** From the near end of its ground, in the dark, or half its length. */
    waits: 3, comes: 40, leaves: 48, along: 1.2, pace: 3.4, lead: 2.3, /** Its pace where it is farther before him than that. */ waitsFor: 2.2, shuns: 26,
    /** Standing it is turned so far from him, radians, the way it will go: its head is on him. */
    turned: 0.6,
    /** A small one goes so far inside the fence, from the middle of its body, and stands with its side to him: from the front it is a post among the fence's. */
    small: { inside: 1.4, turned: 1.2, pace: 4.2 },
    /**
     * How it moves (2026-12-29, seen on a film of it: twenty-four metres of animal came about in a second, were at once at their full pace, and their feet slid). It turns `length` over its own length, radians a second, between these two, and
     * slower as it comes round (`eases`); standing, only once he is so far round (`from`), and then until it is there (`till`). Its feet go round so much of its length off its middle, metres at the most.
     */
    turn: { most: 2.2, least: 0.45, length: 10, eases: 2.2, from: 0.6, till: 0.08, feet: [0.2, 2.5] },
    /** And it gathers and loses so much pace a second, is slower as it has less to go, and goes straight to the place from so near. */
    gathers: { gains: 1.8, loses: 2.6, least: 0.5, eases: 1.3, near: 1.2 },
    /** What one step of the clips as they are drawn covers: metres for each second of it (assets/looks/brochure/herbivores.ts), its walk and each kind's run. */
    strides: { walk: 1.5, run: { gallimimus: 8, triceratops: 8, stegosaurus: 3.5, diplodocus: 4.3 } as Readonly<Partial<Record<SpeciesId, number>>> },
  },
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
