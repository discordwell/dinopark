/**
 * R333 (2026-12-23; three of four fresh players walked to hut after hut for a lit roof sign and found nothing they could use): what is lit on a
 * hut is what is inside it. Rounds lie in its case (power.ts rackAt); a dressing hangs in a white box on its back wall, straight in from the
 * door, in some of the huts, and is used once (power.ts aidAt). Whoever is hurt takes it by hand. A hut with neither is a dark house.
 */
import type { BreachState } from '../../contract/breach.ts'
import type { GameEvent } from '../../contract/game.ts'
import type { SiteCell } from '../../contract/ids.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { AID } from '../data/breach.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import { cellCentreWorld } from '../ids.ts'
import { mend } from './hits.ts'
import { usableOf } from './usable.ts'

/** The night's huts with their dressings laid: about `AID.share` of them, far apart, those without rounds first and one that has both. */
export function withAid(level: BreachLevel): BreachLevel {
  const huts = level.stations.filter((s) => s.cell !== level.strongpoint)
  const at = (cell: SiteCell): Vec2 => cellCentreWorld(cell, level.cellWorldMetres)
  const chosen: SiteCell[] = []
  // The first is the nearest to where he comes out, each other the farthest from those that have one.
  const off = (cell: SiteCell): number => (chosen.length === 0 ? -distance(at(cell), level.opening.door) : Math.min(...chosen.map((c) => distance(at(c), at(cell)))))
  const take = (from: typeof huts, most: number): void => {
    while (chosen.length < most) {
      const left = from.filter((s) => !chosen.includes(s.cell))
      if (left.length === 0) return
      chosen.push(left.reduce((a, b) => (off(b.cell) > off(a.cell) ? b : a)).cell)
    }
  }
  const most = Math.round(huts.length * AID.share)
  take(huts.filter((s) => s.rounds === 0), most - 1)
  take(huts.filter((s) => s.rounds > 0), most)
  return { ...level, stations: level.stations.map((s) => ({ ...s, aid: chosen.includes(s.cell) })) }
}

/** Use at a hut's box, hurt: the dressing is on and the box is empty for the night. Null: it is not what use works now. */
export function takeAid(level: BreachLevel, b: BreachState, events: GameEvent[]): BreachState | null {
  const u = usableOf(level, b)
  if (u?.kind !== 'aid') return null
  const { state, events: said } = mend(b, true)
  // The blood is let stand its least seconds first (YOU_HURT.leastSeconds): the hand stays on the box.
  if (said.length === 0) return state
  events.push(...said)
  // He has seen it empty: his hand does not go back to it (locked.ts).
  const hands = state.hands === undefined ? undefined : { ...state.hands, tried: [...(state.hands.tried ?? []), `aid:${u.station}`] }
  return { ...state, aidUsed: [...(b.aidUsed ?? []), u.station], ...(hands === undefined ? {} : { hands }) }
}
