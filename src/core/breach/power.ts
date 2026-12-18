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

export function refugeDark(level: BreachLevel, relaysOn: readonly boolean[], cell: SiteCell): boolean {
  const station = level.stations.find((s) => s.cell === cell)
  if (station === undefined) return (level.closedCenters ?? []).some((c) => c.door === cell)
  return station.dark || (station.poweredBy !== undefined && !(relaysOn[station.poweredBy] ?? false))
}

/** R90: the relays the strongpoint's door waits for (a level from before R90: every relay). */
export function doorRelaysOf(level: BreachLevel): readonly RelayId[] {
  return level.doorRelays ?? level.relays.map((r) => r.id)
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
 * r77, R87: the relay still off whose box is within use range and in front of you (within
 * `PLAYER.useFacingDegrees` of where you look), if any. The rules' hold and the screen's prompt both ask this.
 */
export function relayInReach(level: BreachLevel, b: Pick<BreachState, 'player' | 'relaysOn'>): LevelRelay | null {
  return boxInReach(level, b.player, (r) => !b.relaysOn[r.id])
}

/** R95(d): a relay already on whose box is in reach as `relayInReach` has it, if any. */
export function relayOnInReach(level: BreachLevel, b: Pick<BreachState, 'player' | 'relaysOn'>): LevelRelay | null {
  return boxInReach(level, b.player, (r) => b.relaysOn[r.id] === true)
}

function boxInReach(level: BreachLevel, player: Pick<BreachState['player'], 'at' | 'yaw'>, which: (r: LevelRelay) => boolean): LevelRelay | null {
  const { at, yaw } = player
  const limit = (PLAYER.useFacingDegrees * Math.PI) / 180
  return (
    level.relays.find((r) => {
      if (!which(r)) return false
      const box = r.box
      const gap = distance(at, box)
      if (gap > PLAYER.useRangeMetres) return false
      if (gap < 1e-6) return true
      const toBox = Math.atan2(-(box.x - at.x), -(box.z - at.z))
      const off = Math.abs(Math.atan2(Math.sin(toBox - yaw), Math.cos(toBox - yaw)))
      return off <= limit + 1e-9
    }) ?? null
  )
}

/** r77, R95(a): the seconds of held use that turn a relay on: the lead relay's are short. */
export const holdSecondsOf = (relay: Pick<LevelRelay, 'kind'>): number => (relay.kind === 'lead' ? HOLDS.leadSeconds : HOLDS.relaySeconds)
