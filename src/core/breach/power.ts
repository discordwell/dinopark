/**
 * Unit `breach-core`. R60, R74, R39: whether a refuge is dark now: a station near the door, a staffed
 * station waiting for its relay's power, or a command center you did not sit in. A dark refuge saves
 * and gives nothing; nobody comes out of it.
 */
import type { BreachState } from '../../contract/breach.ts'
import type { RelayId, SiteCell } from '../../contract/ids.ts'
import type { BreachLevel, LevelRelay } from '../../contract/level.ts'
import { HOLDS, PLAYER } from '../data/breach.ts'
import { distance } from '../geom/vec2.ts'
import { relayBoxGap } from '../../level/pads.ts'

export function refugeDark(level: BreachLevel, relaysOn: readonly boolean[], cell: SiteCell): boolean {
  const station = level.stations.find((s) => s.cell === cell)
  if (station === undefined) return (level.closedCenters ?? []).some((c) => c.door === cell)
  return station.dark || (station.poweredBy !== undefined && !(relaysOn[station.poweredBy] ?? false))
}

/** R90: the relays the strongpoint's door waits for (a level from before R90: every relay). */
export function doorRelaysOf(level: BreachLevel): readonly RelayId[] {
  return level.doorRelays ?? level.relays.map((r) => r.id)
}

/** R114: a relay's lamp on the strongpoint's board, 1-based in the order the way out needs them; null for one it does not need (the lead). */
export function boardNumberOf(level: BreachLevel, relay: RelayId): number | null {
  const at = doorRelaysOf(level).indexOf(relay)
  return at < 0 ? null : at + 1
}

/** R90: the strongpoint's door is open once every relay the way out needs is on. */
export function doorOpen(level: BreachLevel, relaysOn: readonly boolean[]): boolean {
  return doorRelaysOf(level).every((id) => relaysOn[id] === true)
}

/**
 * R88 (asked by look, 2026-12-17 17:34Z): what a refuge is now, told apart on the map and in the world.
 * `empty`: dark from the start (R60), or a command center you did not sit in (R39): nobody, nothing.
 * `waitingForPower`: people in it and no power until its relay is on (R74): a hand-lamp behind the shutters.
 * `staffed`: lit; it gives the rifle, rounds and its flare.
 */
export type StationState = 'empty' | 'waitingForPower' | 'staffed'

export function stationState(level: BreachLevel, relaysOn: readonly boolean[], cell: SiteCell): StationState {
  const station = level.stations.find((s) => s.cell === cell)
  if (station === undefined || station.dark) return 'empty'
  return refugeDark(level, relaysOn, cell) ? 'waitingForPower' : 'staffed'
}

/**
 * r77, R95(b): the relay still off whose case is within use range, the nearest if two are, whatever way
 * you or the box face (the fifth stranger, 2026-12-18: "A's box asked HOLD E only from beside its leg;
 * walked into, it asked nothing"). The rules' hold and the screen's prompt both ask this.
 */
export function relayInReach(level: BreachLevel, b: Pick<BreachState, 'player' | 'relaysOn'>): LevelRelay | null {
  return boxInReach(level, b.player, (r) => !b.relaysOn[r.id])
}

/** R95(d): a relay already on whose case is in reach as `relayInReach` has it, if any. */
export function relayOnInReach(level: BreachLevel, b: Pick<BreachState, 'player' | 'relaysOn'>): LevelRelay | null {
  return boxInReach(level, b.player, (r) => b.relaysOn[r.id] === true)
}

/** Look's ask of 14:27Z: reach is from the drawn box's faces (relayBoxGap), the same from every side. */
function boxInReach(level: BreachLevel, player: Pick<BreachState['player'], 'at'>, which: (r: LevelRelay) => boolean): LevelRelay | null {
  const gap = (r: LevelRelay): number => relayBoxGap(r, player.at)
  return [...level.relays].filter((r) => which(r) && gap(r) <= PLAYER.relayReachMetres + 1e-9).sort((x, y) => gap(x) - gap(y) || x.id - y.id)[0] ?? null
}

/**
 * R115 (2026-12-18): "the horn sounds when the hold begins": the tick a hold starts on a relay with no
 * progress yet, so what it wakes arrives while the hold runs.
 * R101 (the fifth stranger's careful park, 2026-12-18): "the first switch is safe". The lead relay is
 * where a person learns the switch, so its coming on calls nothing: no horn. The horn's lesson (R87)
 * belongs to the relays after it, when the player has a rifle and has seen the truce.
 */
export const hornsWhenOn = (relay: Pick<LevelRelay, 'kind'>): boolean => relay.kind !== 'lead'

/** r77, R95(a): the seconds of held use that turn a relay on: the lead relay's are short; R115: so is a quiet one's. */
export const holdSecondsOf = (relay: Pick<LevelRelay, 'kind' | 'quiet'>): number => (relay.kind === 'lead' ? HOLDS.leadSeconds : relay.quiet === true ? HOLDS.quietSeconds : HOLDS.relaySeconds)

/** R121: the rounds still in a station's rack. */
export function rackAt(level: BreachLevel, b: Pick<BreachState, 'racksTaken' | 'racksLeft'>, station: SiteCell): number {
  if (b.racksTaken.includes(station)) return 0
  return b.racksLeft.find((r) => r.station === station)?.rounds ?? level.stations.find((s) => s.cell === station)?.rounds ?? 0
}
