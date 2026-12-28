/**
 * The front seat of his own rides, by daylight (R405). It is there once he has lived through the night on the island, and from the morning after
 * on; until then nothing anywhere says a word of it, for until that night he is nowhere in this world (R31, R32). What he sees from it is the
 * page's (game/areas/frontSeat.ts).
 */
import type { IsleRun } from './run.ts'

/**
 * On his feet in the park by day (R444), in times the clock's first speed: `pace`, what the island goes at, so that people walk beside him at 1.5 metres a second; and `rides`, what its
 * trains go at, which run three times their own speed at the first; `cabins`, what a gondola does: 5 metres a second.
 */
export const FEET = { pace: 0.08, rides: 1 / 3, cabins: 1 / 8 } as const

/** The night has come to this island and is over: also on one it came to long ago, before there was a seat. */
export const hasSeat = (r: Pick<IsleRun, 'isle' | 'cut'>): boolean => !r.cut && typeof r.isle.big?.came === 'number' && r.isle.big.came <= r.isle.day

export const SEAT = {
  /** Of the clock's first speed, what the island goes at while he rides, and the seconds it takes to come to that and back: a train runs three times as fast as its own speed on it, and people walk so. */
  pace: 0.4,
  eases: 1,
  /** And how fast it goes till the train he waits for is in, in times the first speed. */
  waits: 3,
  /** Seconds he sits on after it has come to a stand. */
  stays: 1.4,
} as const
