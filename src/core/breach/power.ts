/**
 * Unit `breach-core`. 05 rules 6, 7 and 10 (step 5): the night's jobs and the shelter's sockets. A job is a
 * lever (today a `LevelRelay`'s box): hold use within reach of it, from any side, for `JOB.pullSeconds`. The
 * shelter's door opens at K of the M jobs, K = M - `JOB.leftOver`, in any order. Before the pull a job shows a
 * red lamp for each pack in earshot; its horn calls them, one at a time. Every station is lit (the power
 * chain and dark stations are gone); only a command center you did not sit in (R39) is a dark refuge.
 */
import { CRATES } from '../data/ownHands.ts'
import { inHut } from '../../level/hutTurn.ts'
import { robbedAt } from './crates.ts'
import type { BreachState } from '../../contract/breach.ts'
import type { PackId, RelayId, SiteCell } from '../../contract/ids.ts'
import type { BreachLevel, LevelRelay } from '../../contract/level.ts'
import { assetSpec } from '../../contract/asset-names.ts'
import { AID, JOB, PLAYER, RACK } from '../data/breach.ts'
import { MAP_LIE } from '../data/mapNight.ts'
import { cellCentreWorld } from '../ids.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import { relayBoxGap } from '../../level/pads.ts'
import { huntsBySight } from './sight.ts'
import { usableOf, type UsableFrom } from './usable.ts'
import { underGround } from './aloft.ts'

/** R39: a command center you did not sit in is a refuge with nothing in it. 05 rule 10: every station is lit. */
export function refugeDark(level: BreachLevel, _relaysOn: readonly boolean[], cell: SiteCell): boolean {
  return !level.stations.some((s) => s.cell === cell) && (level.closedCenters ?? []).some((c) => c.door === cell)
}

/** The M jobs, in the board's order (R90's `doorRelays`; a level from before R90: every relay). */
export function doorRelaysOf(level: BreachLevel): readonly RelayId[] {
  return level.doorRelays ?? level.relays.map((r) => r.id)
}

/** R114: a job's number on the board, 1-based in `doorRelaysOf`'s order; null for one not on it. */
export function boardNumberOf(level: BreachLevel, relay: RelayId): number | null {
  const at = doorRelaysOf(level).indexOf(relay)
  return at < 0 ? null : at + 1
}

/** 05 rule 7: K, the sockets on the shelter's door: M less `JOB.leftOver`, at least one. */
export function socketsOf(level: BreachLevel): number {
  // lane/way (R178 (4)): under the map's night, the sensors the town's gate waits for: all but MAP_LIE.leftOver of the jobs.
  return Math.max(1, doorRelaysOf(level).length - (level.way === undefined ? JOB.leftOver : MAP_LIE.leftOver))
}

/** 05 rule 7: the sockets filled: the jobs pulled. */
export function socketsDone(level: BreachLevel, relaysOn: readonly boolean[]): number {
  return doorRelaysOf(level).filter((id) => relaysOn[id] === true).length
}

/** The levers of the jobs not yet pulled, in the board's order (09 rule 10's "jobs left"). */
export function jobsLeft(level: BreachLevel, relaysOn: readonly boolean[]): readonly Vec2[] {
  return doorRelaysOf(level).filter((id) => relaysOn[id] !== true).flatMap((id) => level.relays.find((r) => r.id === id)?.box ?? [])
}

/** Where the night ends: the shelter's step, or under the map's night the town's gate (R178 (4)). */
export function wayOut(level: BreachLevel): Vec2 {
  return level.way === undefined ? cellCentreWorld(level.strongpointStep, level.cellWorldMetres) : level.way.town.at
}

/** 05 rule 7: the shelter's door is open once K jobs are pulled, any K. */
export function doorOpen(level: BreachLevel, relaysOn: readonly boolean[]): boolean {
  // lane/way (R178): under the map's night the shelter is the airstrip's, and its door never opens; the way out is the town's gate.
  if (level.way !== undefined) return false
  return socketsDone(level, relaysOn) >= socketsOf(level)
}

/**
 * R88 (asked by look): what a refuge is now. 05 rule 10: every station is `staffed` (lit, its rack seen through
 * the glass); `empty` is a command center you did not sit in (R39). `waitingForPower` is never so since 05 step 5.
 */
export type StationState = 'empty' | 'waitingForPower' | 'staffed'

export function stationState(level: BreachLevel, _relaysOn: readonly boolean[], cell: SiteCell): StationState {
  return level.stations.some((s) => s.cell === cell) ? 'staffed' : 'empty'
}

/**
 * 05 rule 6 and stranger K ("relays take E from one small spot; facing away the bar crawls"): the job not yet
 * pulled whose lever is within `PLAYER.relayReachMetres` of you, from any side and whatever way you face, the
 * nearest if two are. The rules' pull and the screen's prompt both ask this.
 */
export function relayInReach(level: BreachLevel, b: Pick<BreachState, 'player' | 'relaysOn'> | UsableFrom): LevelRelay | null {
  // lane/no-screen (R237): with your own hands, the bar your free hand goes to and nothing else (usable.ts).
  if ('hands' in b && b.hands !== undefined) {
    const u = usableOf(level, b)
    return u?.kind === 'lever' ? u.relay : null
  }
  return boxInReach(level, b.player, (r) => !b.relaysOn[r.id])
}

/** R95(d): a job already pulled whose lever is in reach as `relayInReach` has it, if any. */
export function relayOnInReach(level: BreachLevel, b: Pick<BreachState, 'player' | 'relaysOn'> | UsableFrom): LevelRelay | null {
  if ('hands' in b && b.hands !== undefined) return null
  return boxInReach(level, b.player, (r) => b.relaysOn[r.id] === true)
}

/** Look's ask of 14:27Z: reach is from the drawn box's faces (relayBoxGap), the same from every side. */
function boxInReach(level: BreachLevel, player: Pick<BreachState['player'], 'at'>, which: (r: LevelRelay) => boolean): LevelRelay | null {
  const gap = (r: LevelRelay): number => relayBoxGap(r, player.at)
  // home/rooms (R234): a zone's sensor is seen to in its keepers' room (terminal.ts), never from the ground.
  return [...level.relays].filter((r) => r.zone === undefined && which(r) && gap(r) <= PLAYER.relayReachMetres + 1e-9).sort((x, y) => gap(x) - gap(y) || x.id - y.id)[0] ?? null
}

/**
 * R101 (the fifth stranger's careful park), 05 rule 1: "the first job calls nothing". The job nearest the door
 * (the `lead` kind) has no horn; every other job's horn calls the packs in its earshot.
 */
export const hornsWhenOn = (relay: Pick<LevelRelay, 'kind'>): boolean => relay.kind !== 'lead'

/** 05 rule 6: the seconds of held use that pull a job: the same for every job. */
export const holdSecondsOf = (_relay: Pick<LevelRelay, 'kind'>): number => JOB.pullSeconds

/**
 * 05 rule 6: the red lamps over a job before it is pulled: each pack with a living hunter (one that hunts by
 * sight) within `JOB.earshotMetres` of its lever, that is not already coming for you. The
 * first job shows none (R101). Nearest first: the order its horn calls them.
 */
export function packsInEarshot(b: Pick<BreachState, 'actors' | 'attention'>, relay: Pick<LevelRelay, 'kind' | 'box'>): readonly PackId[] {
  if (!hornsWhenOn(relay)) return []
  const near = new Map<PackId, number>()
  const hostile = new Set<PackId>()
  for (const a of b.actors) {
    if (a.pack === null || a.mode === 'dead' || !huntsBySight(a.kind)) continue
    if (b.attention[a.id]?.state === 'hostile') hostile.add(a.pack)
    const d = distance(a.at, relay.box)
    if (d <= JOB.earshotMetres + 1e-9) near.set(a.pack, Math.min(d, near.get(a.pack) ?? Infinity))
  }
  return [...near].filter(([pack]) => !hostile.has(pack)).sort((x, y) => x[1] - y[1] || x[0] - y[0]).map(([pack]) => pack)
}

/** Round nineteen (RACK): where a station's rack (its ammunition locker) stands, out from the station's left side; on the one night, before it. */
export function rackPoint(level: BreachLevel, station: SiteCell): Vec2 {
  const c = cellCentreWorld(station, level.cellWorldMetres)
  if (level.heights !== undefined) return inHut(level, station, RACK.front.x, RACK.front.z)
  return { x: c.x - (assetSpec('station.security').size[0] as number) / 2 - RACK.besideMetres, z: c.z }
}

/** Round nineteen (RACK): the lit station whose rack you stand at (within reach of its locker, or inside it); null if none. */
export function rackInReach(level: BreachLevel, b: Pick<BreachState, 'player' | 'relaysOn'> | UsableFrom): SiteCell | null {
  if ('hands' in b && b.hands !== undefined) {
    const u = usableOf(level, b)
    return u?.kind === 'rack' ? u.station : null
  }
  if (underGround(level, b.player)) return null
  const st = level.stations.find((s) => b.player.inside === s.cell || distance(rackPoint(level, s.cell), b.player.at) <= PLAYER.useRangeMetres)
  return st === undefined || refugeDark(level, b.relaysOn, st.cell) ? null : st.cell
}

/** R121: the rounds still in a station's rack. */
export function rackAt(level: BreachLevel, b: Pick<BreachState, 'racksTaken' | 'racksLeft' | 'racksSeen'>, station: SiteCell): number {
  if (b.racksTaken.includes(station)) return 0
  const laid = level.stations.find((s) => s.cell === station)?.rounds ?? 0
  return b.racksLeft.find((r) => r.station === station)?.rounds ?? (robbedAt(b, station) ? Math.min(CRATES.leaves, laid) : laid)
}

/** R333: whether a station can mend you: its dressing is there; on a night whose stations say nothing of one, always. */
export function aidAt(level: BreachLevel, b: Pick<BreachState, 'aidUsed'>, station: SiteCell): boolean {
  return level.stations.find((s) => s.cell === station)?.aid !== false && b.aidUsed?.includes(station) !== true
}

/** The lid of a station's first-aid box, metres (`y` over the station's floor). */
export function aidPoint(level: BreachLevel, station: SiteCell): Vec2 & { readonly y: number } {
  return { ...inHut(level, station, AID.box.x, AID.box.z), y: AID.box.y }
}

/** R333: whether anything of a station is lit: there are rounds in its case or a dressing in its box. */
/** What is known of a dead keeper's pack once it was opened, among what his hand has tried (HandsState.tried). */
export const packOf = (lie: number): string => `lie:${lie}`
/** Whether the pack of the one who lies there has its dressing in it still: then the cross is on it. */
export const packHolds = (level: Pick<BreachLevel, 'lie'>, b: Pick<BreachState, 'hands'>, lie: number): boolean => level.lie?.[lie]?.aid === true && b.hands?.tried?.includes(packOf(lie)) !== true

export const stationHolds = (level: BreachLevel, b: Pick<BreachState, 'racksTaken' | 'racksLeft' | 'racksSeen' | 'aidUsed'>, station: SiteCell): boolean =>
  rackAt(level, b, station) > 0 || aidAt(level, b, station)
