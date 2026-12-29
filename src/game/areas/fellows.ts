/**
 * Who rides with him when he has got on something of his on his feet (R444). The park's own riders get on and off by the island's clock, which nearly stands meanwhile while his train goes
 * at its own speed: in the seat behind him they would come and go in mid-air. So whoever sits with him sits there as long as he does, and till the train has gone from where he got off.
 * How many: as many as wait for that ride or are on it, as he sees them (core/running/besideHim.ts).
 */
import { COASTER_RUN } from '../../core/data/coaster.ts'
import { LINE_CABINS } from '../../core/data/gondola.ts'
import { coasterById } from '../../core/frontback/coasterRead.ts'
import { linesHere, type FbPark } from '../../core/frontback/park.ts'
import { seenBeside } from '../../core/running/besideHim.ts'
import type { Run } from '../../core/running/state.ts'
import type { Placed } from '../builder/gondolaScene.ts'
import type { Walker } from '../builder/crowd.ts'

export interface HisCar { readonly ride: number; readonly k: number }
/** Seconds they are there after he has got off. */
const STAYS = 25
/** Of the seats of a full one, at most: a few stay free. */
const FULL = 0.85

/** The seats beside his own: a train's front bench is his (coasterScene.ts), and as many stand behind him in a cabin as have room there. */
export function seatsBeside(park: Pick<FbPark, 'coasters' | 'lines' | 'farLines'>, ride: number): number {
  if (coasterById(park, ride)) return COASTER_RUN.cars * COASTER_RUN.seats - 2
  const l = linesHere(park).find((x) => x.id === ride)
  return l ? Math.min(4, LINE_CABINS.seats[l.cabin] - 1) : 0
}

export interface Fellows {
  /** Those who sit there now; `his`: the one he is in. `falls`: it goes down. */
  frame(run: Pick<Run, 'park' | 'parties'>, his: HisCar | null, seconds: number, seat: (ride: number, k: number, i: number) => Placed | null, falls: boolean): readonly Walker[]
  /** Whether this one is theirs: nobody else is drawn in it. */
  has(ride: number, k: number): boolean
  /** The ride they sit in; null with nobody. */
  ride(): number | null
  over(): void
}
export function createFellows(): Fellows {
  let on: (HisCar & { readonly n: number; readonly who: number }) | null = null, left = 0, clock = 0, nth = 0
  return {
    frame(run, his, seconds, seat, falls) {
      clock += seconds
      if (his && (on?.ride !== his.ride || on.k !== his.k || left > 0)) {
        const theirs = run.parties.reduce((n, p) => n + (p.ride?.line === his.ride ? p.size : 0), 0)
        on = { ...his, n: Math.min(Math.round(seatsBeside(run.park, his.ride) * FULL), seenBeside(theirs)), who: ++nth * 37 }
      }
      left = his || !on ? 0 : left + seconds
      if (left > STAYS) { on = null; left = 0 }
      if (!on) return []
      const { ride, k, n, who } = on
      return Array.from({ length: n }, (_, i): Walker | null => {
        const p = seat(ride, k, i)
        return p && { x: p.x, y: p.y, z: p.z, facing: p.facing, variant: who + i * 11, sits: true, clip: falls || (i * 7 + Math.floor(clock / 4)) % 5 === 0 ? 'wave' : 'idle' }
      }).filter((w) => w !== null)
    },
    has: (ride, k) => on?.ride === ride && on.k === k,
    ride: () => on?.ride ?? null,
    over() { on = null; left = 0 },
  }
}
