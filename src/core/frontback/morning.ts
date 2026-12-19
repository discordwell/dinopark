/**
 * 04 8.5, the morning after: "Afterwards it is morning in the same park. Broken pens have no stars and
 * mend by the same needs. The lost are named at their stations. The bell is still ahead and the
 * mammoths still land." One function from the park at the cut and what the night reports to the park
 * the same rules then run on to the bell.
 */
import { ICE_AGE } from '../data/frontBack.ts'
import { draftOf, occupiedRoom, type FbPark } from './park.ts'
import { nightAhead } from './iceAge.ts'
import { stillBroken } from './rules.ts'

/** What the night reports back to the builder (agreed with gameplay in asks/gameplay.md). */
export interface NightReport {
  readonly ending: 'contain' | 'escape'
  /** The pens whose animals were out in the night (loose, or the headline's), by the pen's id. */
  readonly broken: readonly number[]
  /** The detail lost in the night, each with the building they waited in, or -1 for those with the player. */
  readonly fallen: readonly { readonly name: string; readonly building: number }[]
}

/**
 * The park the morning after the cut. The night takes no day from the calendar: the morning is the
 * build of the same day the cut came in. The bell is ICE_AGE.morningDays ahead or as far as it was,
 * whichever is more (R128 (2)); at a cut at the bell the build is over and the morning only records
 * the night. Contain and escape give the same morning;
 * the ending is kept on the attack for the screen.
 */
export function morningAfter(park: FbPark, night: NightReport): FbPark {
  if (!nightAhead(park)) throw new Error('the morning comes only after a cut whose night is ahead')
  const draft = draftOf(park)
  draft.attack = { ...park.attack!, ending: night.ending }
  // R128 (2): the bell waits for the mending, ICE_AGE.morningDays ahead or as far as it was.
  if (!park.over) draft.deadline = Math.max(park.deadline, park.day + ICE_AGE.morningDays)
  const pens = new Set(park.pens.map((p) => p.id))
  draft.broken = [...new Set([...park.broken, ...night.broken.filter((id) => pens.has(id))])].sort((a, b) => a - b)
  // Each is named at the building they waited in, or the room the player sat in when they were with the player.
  const room = occupiedRoom(park).id
  const at = (b: number): number => (park.buildings.some((x) => x.id === b) ? b : room)
  draft.fallen = [...park.fallen, ...night.fallen.map((f) => ({ name: f.name, building: at(f.building) }))]
  return draft
}

/** The open park: the bell has rung and the night's ending is behind it; the player may stay and build (builder, round fourteen). */
export const parkOpen = (park: FbPark): boolean => park.over && !!park.attack?.ending

/**
 * R133: in the open park no day runs to end, so a broken pen mends the moment it is seen and kept.
 * `act` mends after every click it accepts there; the screen mends once when the last card is put away.
 */
export function mendOpen(park: FbPark): FbPark {
  if (!parkOpen(park)) return park
  const broken = stillBroken(park)
  return broken.length === park.broken.length ? park : { ...park, broken }
}
