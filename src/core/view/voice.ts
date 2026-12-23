/**
 * What the assistant may say in the running zoo (R328): what is true now, once. The line under everything is his one need
 * (frontback/players.ts); those that come and go with the purse are said once for each reason and not again for some days.
 */
import type { Need } from '../frontback/players.ts'

/** Days before he says the same thing for the same reason again. */
export const AGAIN_DAYS = 3
/** Seconds a line has to have stood to have been said. */
const READ_SECONDS = 3

/** The reason of a need that the purse alone brings and takes; null for one that is about a pen as it stands, which is said whenever it is so. */
export function reasonOf(need: Need): string | null {
  switch (need.kind) {
    case 'animal': return `animal:${need.species}:${need.scene?.tag ?? ''}`
    case 'land': return `land:${need.plot}`
    case 'tower': return `tower:${need.pen}:${need.tier}`
    case 'save':
    case 'no-room': return need.kind
    default: return null
  }
}

/** What he has said: the need he is at, how long its line has been up, whether he keeps quiet about it, and the day each reason last went. */
export interface Spoken {
  readonly now: string | null
  readonly stood: number
  readonly quiet: boolean
  readonly went: ReadonlyMap<string, number>
}
export const NOTHING_SPOKEN: Spoken = { now: null, stood: 0, quiet: false, went: new Map() }

/** A frame on: `up` while the need's own line is what is on the screen. */
export function spokenNext(was: Spoken, need: Need, day: number, seconds: number, up: boolean): Spoken {
  const now = reasonOf(need)
  if (now === was.now) return up && !was.quiet && now !== null ? { ...was, stood: was.stood + seconds } : was
  const went = was.now !== null && !was.quiet && was.stood >= READ_SECONDS ? new Map(was.went).set(was.now, day) : was.went
  const last = now === null ? undefined : went.get(now)
  return { now, stood: 0, quiet: last !== undefined && day - last < AGAIN_DAYS, went }
}
