/**
 * What it does to him to tear the wires of a hall's sensor out (R447: data/terminal.ts; until 2026-12-27 a siren wound by hand). R371, 2026-12-25 (playtest far-5: the second "not as strong
 * as the first time: I knew it, and I knew nothing could come down"): once they are out and it is still, that goes by its place in his night. R418, 2026-12-27 (playtest far-10: the lamps that sink were "better than
 * the first", and the third "had nothing new. MINDED a little"): while he is at them it goes by the hall. Each hall has one thing of its own, made of what stands in it, that happens behind his back or at the edge
 * of his eye; it bears to be looked at, or is gone by then; and it is over soon after they are out. The landing's, always the first, has none: feet gather overhead, and sniff. Nothing ever comes in.
 * Seconds, and shares of his time at the wires; every number a [guess].
 */
import type { HallId } from './halls.ts'

export type Silence =
  /** Nothing gathers while he is at it. As the hum stops they call to one another in the stillness: far off, nearer, nearer, silence, and right above him. */
  | 'answered'
  /** Nobody comes. No feet, no breath, no call; when the wires are out, nothing at all, below ground and above it. */
  | 'nobody'

/** The sensor of the `nth` area he comes to (from 0) of `of`; undefined: what lives there gathers over it. In a night of more than four these two take turns until the last. */
export const silenceOf = (nth: number, of: number): Silence | undefined => (nth <= 0 ? undefined : nth >= of - 1 ? 'nobody' : nth % 2 === 1 ? undefined : 'answered')

/** What happens in a hall while he is at the wires, and in no other. */
export type HallOwn =
  /** Something steps on the great scale in the dark end: its hand goes up, and with it that of the small face beside the terminal. */
  | 'scale'
  /** The eggs have lain in its hum. As it falters they tap in their shells, and in the stillness after it all of them at once. */
  | 'eggs'
  /** The lamps hang on the same wires, and he works on in the dark; behind him a door goes up by itself. */
  | 'lamps'
  /** What leans over the shaft takes the rain and the grey light from the floor. */
  | 'shaft'
  /** Something walks between the rows: the hooks chink, one after another, nearer. */
  | 'hooks'
  /** Something leans on the great tree: it groans, and the lantern in it swings. */
  | 'tree'
  /** It is the shift's end, and the clock strikes a card for each of them. */
  | 'cards'

export const OWN_OF: Readonly<Record<HallId, HallOwn>> = { hatchery: 'eggs', stables: 'scale', high: 'shaft', safari: 'hooks', aviary: 'lamps', woods: 'tree', townroad: 'cards' }

export const SILENCE = {
  lamps: {
    /** They sink between these shares of his time at them. */
    sinks: [0.04, 0.5],
    /** The door farthest behind him goes up at so much of it, and stands open so long after they are out. */
    door: { at: 0.7, stays: 45, /** It comes down as he comes so near. */ shyMetres: 9 },
    /** After they are out the lamps come back at these seconds, by another way, each step so much of their light. */
    back: [[1.5, 0.3], [2.05, 0.62], [2.45, 0.5], [2.8, 1]] as readonly (readonly [at: number, share: number])[],
  },
  answered: {
    /** Seconds after they are out, how far off (metres), and from where (turns round him); how high the voice. */
    calls: [[2.6, 92, 0.1, 0], [4.7, 84, 0.62, 1], [6.3, 70, 0.33, 2], [7.5, 60, 0.85, 1], [8.8, 46, 0.5, 3], [9.7, 40, 0.08, 0], [10.9, 27, 0.72, 2], [11.5, 21, 0.27, 3]] as readonly (readonly [at: number, metres: number, turn: number, voice: number])[],
    /** From the hum's end nothing else is heard. Then this, over his head, and what lives there comes to the hatches; the lamps give for a moment. */
    last: 15.6,
    flinch: { from: 0.7, seconds: 1.7, to: 0.12 },
  },
  nobody: {
    /** The quiet begins as the last of the terminal is heard and lasts so long. What hunts there keeps so far from the hall and its hatches until it is over. */
    seconds: 115,
    awayMetres: 70,
    /** What is nearer than this above ground is heard all the same. */
    nearMetres: 14,
  },
} as const

/**
 * R418 (breach/behindHim.ts): how what a hall has of its own comes and goes. It comes between the shares `rises` of his time at the wires, in so many `steps`, each heard. His arm is behind the casing wherever he looks
 * (usable.ts): with it so near the middle of his look (BEHIND_SEEN.sight, degrees) and no less than `least` of it there, he has it before his eyes for `holds` seconds, and then it goes in `goes`; what `bears` it goes on
 * under his eyes. The wires out, it goes by itself `after` that. Once a night.
 */
export interface Behind {
  readonly rises: readonly [number, number]
  readonly steps: number
  readonly holds: number
  readonly goes: number
  readonly bears?: true
  readonly after?: number
}
export const BEHIND_SEEN = { sight: 36, least: 0.14, after: 0.5 } as const
export const BEHIND = {
  /** What stepped on it is heard to step off so long after its hand has begun to sink (`off`). */
  scale: { rises: [0.1, 0.8], steps: 14, holds: 0.45, goes: 2.1, off: 1.5 },
  /**
   * Each rocks in its straw while it taps, so far over and so often a second. As the last is still, one peeps (`peeps`, seconds after). The owner, 2026-12-27: "I like the scene with the eggs where the character keeps glancing
   * back over their shoulder": from the first pull on, whether he looks or not, and longest once the hum is gone.
   */
  eggs: { rises: [0.44, 1], steps: 18, holds: 0, goes: 0.7, rocks: 0.17, hertz: 2.6, peeps: 2.4, bears: true, after: 3.6 },
  /** The rain that falls into the basin is heard every so often while no more than so much of it is held off. A drop falls, and there is a breath, so long after. */
  shaft: { rises: [0.16, 0.62], steps: 3, holds: 2, goes: 1.5, rain: { every: 1.9, till: 0.5 }, drop: 0.5, breath: 1 },
  /** A step for each pair of bundles from the far end on; so far over it swings, so often a second, and is still after so long (`stills`). */
  hooks: { rises: [0.12, 0.84], steps: 5, holds: 0, goes: 9, swings: 0.13, hertz: 0.42, stills: 9 },
  /** The lantern swings so far, so often a second. */
  tree: { rises: [0.1, 0.55], steps: 4, holds: 0.8, goes: 7, swings: 0.42, hertz: 0.33 },
} as const

/**
 * 548 (a playtester who mends lifts, 2026-12-27, of the first hall's sleeper in its slings, as the siren of then stood: "I was afraid it would wake it. It did not: hm."): who sleeps in the treatment bay of a hall whose
 * terminal goes dumb stirs, and sinks back; no harm in it. Seconds since the wires came out: `up` and `down` its head, `opens` and `shuts` its eye, `blinks` once between; till `over` its monitor beats quicker, `quick` seconds apart
 * at the most, `loud` in the stillness, and is heard all through the hall: the bay lies fifteen to twenty metres behind whoever stands at the terminal, and it stays up till he can be at the glass.
 */
export const STIRS = { up: [0.8, 2.4], opens: [1.7, 2.4], blinks: 6.6, shuts: [9.4, 10.6], down: [9.9, 12.8], over: 16.5, quick: 0.62, loud: 1.7 } as const
const between = (t: number, [from, to]: readonly [number, number]): number => { const k = Math.max(0, Math.min(1, (t - from) / (to - from))); return k * k * (3 - 2 * k) }
/** How far it is up out of its sleep, and how far its eye is open, 0 to 1 each. */
export const stirsAt = (t: number): { readonly up: number; readonly eye: number } => ({
  up: between(t, STIRS.up) * (1 - between(t, STIRS.down)),
  eye: between(t, STIRS.opens) * (1 - between(t, STIRS.shuts)) * (Math.abs(t - STIRS.blinks) < 0.11 ? 0 : 1),
})
/** When its monitor beats, from the wires on, `calm` seconds apart but for what wakes in it. */
export function beatsOf(calm: number): readonly number[] {
  const out: number[] = []
  // It hears the hum stop before it moves, and is the last to be still.
  for (let t = 0.35; t < STIRS.over; t += calm + (STIRS.quick - calm) * between(t, [0, 1.8]) * (1 - between(t, [STIRS.shuts[0], STIRS.over]))) out.push(t)
  return out
}

/** The old woods' lantern that swings: on a bracket of the trunk, the way it stands out from that (radians from the hall's +Z toward its +X), so far from the trunk's middle, its hook so high. */
export const LANTERN = { turn: 0.62, out: 1.96, high: 2.69 } as const

/**
 * The town road's clock (R418, and the coordinating session's word of 2026-12-27 on it): it strikes one card for each of the six who lives this night, the first at `from` of his time at the wires, one every `every`
 * seconds and none while he has it before his eyes; what is left over is struck after they are out. For each who does not live a card lies on the floor before it, unstamped, from the first. Nobody says it,
 * nothing on a card can be read, and nothing counts them for him.
 */
export const CARDS = { from: 0.12, every: 1.45, /** Its lamp burns so long with a stroke. */ lit: 0.55, of: 6, /** Where they lie, before its middle: aside, out from the wall, and how each is turned. */ lie: [[-0.42, 0.92, 0.5], [0.31, 1.12, -0.3], [-0.05, 1.46, 1.2], [0.74, 1.3, 2.2], [-0.78, 1.38, -0.9], [0.2, 0.74, 0.15]] as readonly (readonly [aside: number, out: number, turned: number])[] } as const

/**
 * 585 (breach/timeClock.ts): his own card at that clock, in the clock's frame: along the wall, high, out from it, metres. Out of the box under it to its `mouth`, struck so long after, there so long, and in its rack, the
 * free place of the one or the other (halls/a-townroad.ts `clock`), in so many `seconds` all told.
 */
export const HIS_CARD = {
  reach: 1.5, from: [0.05, 0.98, 0.74], mouth: [0, 1.2, 0.6], racks: { down: [0.807, 1.39, 0.315], up: [-0.587, 1.39, 0.315] }, strikes: 0.55, stays: 0.3, seconds: 1.5,
} as const satisfies { readonly reach: number; readonly from: P3; readonly mouth: P3; readonly racks: Readonly<Record<'down' | 'up', P3>>; readonly strikes: number; readonly stays: number; readonly seconds: number }
type P3 = readonly [along: number, high: number, out: number]

/**
 * The stables' great scale, in their hall's own frame (data/halls.ts), where what is saddled there is weighed: a plate of steel let into the floor, `w` by `d`; behind it on a post a clock's face with one hand,
 * `radius` metres, its middle so `high`; a wire along the ceiling to the small face beside the terminal, turned `turn` toward whoever stands at it. The hand goes round by `turns` of a whole turn at the most,
 * and stands so far round (`his`) for a man.
 */
export const SCALE = {
  plate: { x: 0, z: -12.3, w: 2.7, d: 3 },
  post: { x: 0, z: -14.05, w: 0.9, d: 0.6 },
  face: { z: -13.72, high: 2.95, radius: 0.92 },
  small: { x: -2, z: 15.1, high: 1.9, radius: 0.29, turn: Math.PI - 0.72 },
  turns: 0.78,
  his: 0.065,
} as const
