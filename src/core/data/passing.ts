/**
 * R377 (playtest far-6: "creeping in the dark was not dull when I had just heard something. It was dull when I had not"): what is met where his ways are emptiest (journey/passing.ts). Each kind once in a whole night, at its
 * own place and never by the clock. None is an attack and none speaks as a hunter does that has noticed him: a "huh", a bark, a growl and the long call mean what they mean. Metres and seconds; every number a [guess].
 */
import type { SoundName } from '../../contract/view.ts'

export type PassingKind = 'paces' | 'quarrel' | 'across' | 'between' | 'behind' | 'sleeper' | 'claws' | 'lamp' | 'yelp' | 'trots' | 'settles' | 'noses'
/** One sound of it: when, what, how far on along his way and how far to its side (the side is the place's own), how loud. */
type Beat = readonly [at: number, sound: SoundName, ahead: number, aside: number, loud: number]
const feet = (from: number, n: number, every: number, a: readonly [number, number], b: readonly [number, number], loud = 0.9): Beat[] => Array.from({ length: n }, (_, i): Beat => [from + i * every, 'animal.step', a[0] + ((b[0] - a[0]) * i) / (n - 1), a[1] + ((b[1] - a[1]) * i) / (n - 1), loud])

export const PASSING = {
  /** An area has so many, a road so many. He has come to one within `near`; it waits while a hunter is within `clear`. None nearer to another than `apart`, nor to what is something already than `off`. */
  area: 2, road: 1, near: 8, clear: 36, apart: 85, off: 16, every: 7,
  /** `paces`: for so long one step for each of his, so far to the side and behind; it stands when he stands. `lamp`: the burning lamp so far ahead is out for so long. */
  paces: { seconds: 15, aside: 9, behind: 5 },
  lamp: { from: 14, to: 60, within: 0.9, seconds: 24, stutters: [[0.4, 0.6], [0.9, 1.2]] as readonly (readonly [number, number])[] },
  beats: {
    paces: [], lamp: [[0.3, 'stir.lamp', 0, 0, 0]],
    // Two over something, behind what stands there; one has it; quiet.
    quarrel: [[0, 'pack.chitter', 8, 24, 1.2], [1.1, 'animal.snort', 10, 25, 1], [1.9, 'pack.chitter', 7, 25, 1.3], [3.2, 'animal.snort', 9, 24, 1.1], [3.8, 'pack.chitter', 9, 26, 0.9]],
    across: [...feet(0, 9, 0.22, [22, -13], [20, 13]), [2.6, 'animal.contact', 19, 19, 0.8]],
    between: [[0, 'animal.contact', 15, 14, 0.9], [2.4, 'animal.contact', -13, -15, 0.9], [5.6, 'animal.contact', 17, 15, 0.7]],
    behind: [...feet(0, 4, 0.5, [-15, 2], [-11, 1], 0.8), [3.4, 'animal.sniff', -11, 1, 0.8]],
    sleeper: [[0, 'animal.asleep', 6, 7, 0.9], [4.3, 'animal.asleep', 4, 7, 0.9], [8.7, 'animal.asleep', 0, 7, 0.9]],
    claws: [[0, 'gate.claws', 9, 20, 0.7], [1.7, 'gate.claws', 10, 20, 0.6], [3.2, 'animal.sniff', 10, 19, 0.9]],
    yelp: [[0, 'pack.wound', 34, 22, 1], [2.2, 'pack.flee', 34, 24, 0.8]],
    trots: [[0, 'animal.snort', 10, 10, 1], ...feet(0.9, 9, 0.3, [11, 11], [24, 27])],
    settles: [...feet(0, 3, 0.55, [13, 12], [12, 11], 0.8), [2, 'animal.lies', 12, 11, 0.9]],
    noses: [[0, 'animal.sniff', 8, -11, 0.9], [2.1, 'animal.sniff', 5, -12, 0.9], [4.4, 'animal.breath', 3, -12, 0.7]],
  } satisfies Record<PassingKind, readonly Beat[]> as Readonly<Record<PassingKind, readonly Beat[]>>,
}
export const PASSING_KINDS = Object.keys(PASSING.beats) as readonly PassingKind[]
