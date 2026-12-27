/**
 * 04 8.5, the morning after: "Afterwards it is morning in the same park. Broken pens have no stars and
 * mend by the same needs. The lost are named at their stations. The bell is still ahead and the
 * mammoths still land." One function from the park at the cut and what the night reports to the park
 * the same rules then run on to the bell. A ground (core round nine) is counted as a pen is: its fence broken
 * when its animals were out, and its dead gone from its head.
 */
import type { Deed } from '../../contract/journey.ts'
import { ICE_AGE } from '../data/frontBack.ts'
import { draftOf, occupiedRoom, type FbPark } from './park.ts'
import { nightAhead } from './iceAge.ts'

/** What the night reports back to the builder (agreed with gameplay in asks/gameplay.md). */
/** Which way the player left the night: the shelter door (on the island, the plane's) or the town (07 rule 19). */
export type WayOut = 'plane' | 'town'

export interface NightReport {
  readonly ending: 'contain' | 'escape'
  /**
   * Which way the player left (07 rule 19; core sixteen): absent, the door, the only way the built night has; 'town'
   * once the night has the run for the town, which shuts the island's strip (island/morning.ts).
   */
  readonly way?: WayOut
  /** The pens whose animals were out in the night (loose, or the headline's), by the pen's id; and the grounds', by the ground's id (core round nine). */
  readonly broken: readonly number[]
  /** The animals killed in the night, by the pen or ground they lived in; absent: none counted (a night, or a save, from before core round nine). */
  readonly dead?: readonly { readonly home: number; readonly count: number }[]
  /** The pens whose animal stood before him in the night, and lives (R390). */
  readonly seen?: readonly number[]
  /** Of those, whom he had a loaded gun for, and fired none of it there; and the pens whose animal he hit (R408, D270). */
  readonly held?: readonly number[]
  readonly struck?: readonly number[]
  /**
   * The detail lost in the night, each with the building nearest where they fell, or -1 for the room the player sat in.
   * `cut` (gameplay round nineteen, R160): one the cut took before the night's first frame, the day's price, on no card
   * and in no row of the night: the morning's to say. Absent: a man who died in the player's frame.
   */
  readonly fallen: readonly { readonly name: string; readonly building: number; readonly cut?: true; /** Out on a road between two areas, metres of the island (R394): his wreath lies there. */ readonly road?: { readonly x: number; readonly z: number } }[]
  /** R389, on the island: the pens whose animals know him since the night; and what he did for one there that nobody asked of him. Absent: none, nothing. */
  readonly knows?: readonly number[]
  readonly did?: readonly Deed[]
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
  const homes = new Set([...park.pens.map((p) => p.id), ...park.grounds.map((g) => g.id)])
  draft.broken = [...new Set([...park.broken, ...night.broken.filter((id) => homes.has(id))])].sort((a, b) => a - b)
  // A ground's dead are gone from its head: a pen holds one animal or its packs, with no head to count down.
  const dead = (id: number): number => (night.dead ?? []).filter((d) => d.home === id).reduce((n, d) => n + d.count, 0)
  draft.grounds = park.grounds.map((g) => (dead(g.id) ? { ...g, head: Math.max(0, g.head - dead(g.id)) } : g))
  // Each is named at the building they waited in, or the room the player sat in when they were with the player.
  const room = occupiedRoom(park).id
  const at = (b: number): number => (park.buildings.some((x) => x.id === b) ? b : room)
  draft.fallen = [...park.fallen, ...night.fallen.map((f) => ({ name: f.name, building: at(f.building), ...(f.cut ? { cut: true as const } : {}) }))]
  return draft
}

/**
 * The open park: the bell has rung and the night's ending is behind it; the player may stay and build
 * (builder, round fourteen), and its days still run with no number to meet (R138 (1)).
 */
export const parkOpen = (park: FbPark): boolean => park.over && !!park.attack?.ending
