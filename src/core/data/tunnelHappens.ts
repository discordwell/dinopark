/**
 * R354, 2026-12-24 (three playtesters: "80 s of the same steel box, too long", "dull like the first", "waiting for something that never came"): what happens in the keepers' tunnels on the
 * island's night (src/core/breach/tunnelHappens.ts). Each kind once in a night, whichever tunnels he takes. Metres and seconds; every number a [guess].
 */
import type { HeartId } from './areas.ts'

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
  /** A telephone on the wall rings till he stands before it. */
  | 'phone'

/** The area's own, which its first long tunnel has. */
export const AREAS_OWN: Readonly<Partial<Record<HeartId, Happens>>> = { landing: 'paces', hatchery: 'scurry' }
/** And the rest, each where it is still to come. */
export const ANYWHERE: readonly Happens[] = ['dark', 'knock', 'steam', 'speaker', 'cart', 'phone']

export const HAPPENS = {
  /** The first so far into a tunnel, the next so far after it, none so near its end. */
  first: 27,
  every: 58,
  end: 12,
  /** How near he has to come for it, along the tunnel, and how long it goes on. */
  near: { stands: 5, over: 6, paces: 3, scurry: 3, dark: 4, knock: 6, steam: 7, speaker: 9, cart: 19, phone: 22 },
  over: { over: 7, paces: 14, scurry: 9, dark: 7.4, knock: 9, steam: 9, speaker: 6.5, cart: 3.6, phone: 60 },
  /** The dark: how far ahead the first lamp goes, seconds from one to the next, how long until the first comes back. */
  dark: { ahead: 30, each: 0.36, back: 5.4 },
  /** How far the barrow rolls; how near the telephone lets him come. */
  rolls: 7.5,
  /** The barrow: so far off the tunnel's middle, half as long and half as wide as it is. */
  barrow: { off: 1.08, long: 0.7, wide: 0.36 },
  answers: 2.6,
} as const
