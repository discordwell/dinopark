/**
 * R354, 2026-12-24 (three playtesters: "80 s of the same steel box, too long", "dull like the first", "waiting for something that never came"): what happens in the keepers' tunnels on the
 * island's night (src/core/breach/tunnelHappens.ts). Each kind once in a night, whichever tunnels he takes. Metres and seconds; every number a [guess].
 */
import type { Kind } from './areas.ts'

export type Happens =
  /** What walks over this area goes over the tunnel, from before him to behind him; on the landing one heavy walker that keeps his pace, and stops when he does. */
  | 'over' | 'paces'
  /** Small feet in the duct along the ceiling, beside him all the way. */
  | 'scurry'
  /** The lamps before him go out one by one toward him; it is dark; they come back. The ladder's own light never goes. */
  | 'dark'
  /** Three knocks on a pipe, a long way ahead; and again; and then behind him. */
  | 'knock'
  /** A pipe bursts across the walk. */
  | 'steam'
  /** A loudspeaker on the wall comes on: four slow notes, and a breath. */
  | 'speaker'
  /** A barrow rolls a little way out of the dark, by itself, and stands. */
  | 'cart'
  /** A telephone on the wall rings till he answers it. */
  | 'phone'
  /** R377: after the last of the night's sensors, and then alone: all of them go over him, from one side to the other, the way to the gate; and it is quiet again. */
  | 'goes'

/** The area's own, which its first long tunnel has. */
export const AREAS_OWN: Readonly<Partial<Record<Kind, Happens>>> = { landing: 'paces', hatchery: 'scurry' }
/** And the rest, each where it is still to come. */
export const ANYWHERE: readonly Happens[] = ['dark', 'knock', 'steam', 'speaker', 'cart', 'phone']

export const HAPPENS = {
  /** The first so far into a tunnel, the next so far after it, none so near its end. */
  first: 27,
  every: 58,
  end: 12,
  /** In his own tunnels (breach/hisWays.ts): the first so far before him as he comes into a straight stretch, for none appears where he looks; what of it hangs on a wall or stands by one. */
  his: { first: 24, walls: ['steam', 'speaker', 'phone', 'knock'] as readonly Happens[] },
  /** How near he has to come for it, along the tunnel, and how long it goes on. */
  near: { stands: 5, over: 6, paces: 3, scurry: 3, dark: 4, knock: 6, steam: 7, speaker: 9, cart: 19, phone: 22, goes: 4 },
  over: { over: 7, paces: 14, scurry: 9, dark: 7.4, knock: 9, steam: 9, speaker: 6.5, cart: 3.6, phone: 60, goes: 17.5 },
  /**
   * All of them over him: seconds after it began, how far short of him or past him on their way (metres), and who: the many on light feet, the heavy ones, and the one time something larger. The lamps by him give at `lamps`, and the
   * ground at `shakes` [seconds, how hard]. It is so far down the tunnel he goes out by, as a share of it, and no nearer the door than `from`.
   */
  goes: {
    share: 0.3, from: 9, /** Shorter than this he would have the lid up before they were all over him. */ least: 60,
    over: [[0, -40, 'pack', 0.8], [1.5, -31, 'herd', 0.8], [2.7, -24, 'pack', 1], [3.7, -17, 'herd', 1], [4.9, -10, 'pack', 1], [5.8, -4, 'herd', 1.15], [7, 1, 'looks', 1.1], [7.6, 5, 'pack', 1], [8.8, 9, 'herd', 1.15], [10.1, 17, 'pack', 1], [11.3, 25, 'herd', 1], [13, 34, 'pack', 0.9], [14.6, 44, 'herd', 0.8]] as readonly (readonly [at: number, ahead: number, who: 'pack' | 'herd' | 'looks', loud: number])[],
    lamps: [[5.9, 6.05], [7.02, 7.3], [8.3, 8.42], [9.7, 9.86]] as readonly (readonly [number, number])[], lampMetres: 22,
    shakes: [[5.8, 0.4], [7, 0.85], [8.3, 0.7], [9.4, 0.55], [10.6, 0.35]] as readonly (readonly [number, number])[],
  },
  /** The dark: how far ahead the first lamp goes, seconds from one to the next, how long until the first comes back. */
  dark: { ahead: 30, each: 0.36, back: 5.4 },
  /** How far the barrow rolls; nearer than `answers` metres to it the telephone goes on ringing however long it has. */
  rolls: 7.5,
  /** The barrow: so far off the tunnel's middle, half as long and half as wide as it is. */
  barrow: { off: 1.08, long: 0.7, wide: 0.36 },
  answers: 9,
  /** Its lamp burns on so many seconds after it is silent: it went out as he came to it, and whoever turned to answer found a bare wall (day-3, 246). */
  glows: 25,
} as const
