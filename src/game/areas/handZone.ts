/**
 * Which of his zones the thing in his hand is for (far-faults 696): the one under the pointer, whichever zone's tray he took it from. Zones are small and reach into each other's frames, so the
 * land he points at is often the next zone's; what fits there, what it costs and what a click does are asked of that one. The tray and the picture stay with the zone in view.
 */
import type { AreaReading } from '../../core/areas/reading.ts'
import { areaName, areaUnder, type Isle } from '../../core/areas/state.ts'
import type { HeartId } from '../../core/data/areas.ts'
import type { SceneryKind } from '../../core/data/scenery.ts'
import { SAY } from './areasWords.ts'
import { hasHouseFor, sameTool, type Tool } from './areasUi.ts'

export interface HandZone {
  readonly on: HeartId
  /** He points at another zone of his, into which it does not go. */
  readonly out: boolean
}
/**
 * `at`: the place of the island under the pointer; null where there is none, as with a finger that is lifted. `was`: the zone it has been for: there it stays over ground that is nobody's.
 * `stays`: the only one it can be for; null: any of his.
 */
export function handZone(isle: Pick<Isle, 'areas'>, at: { readonly x: number; readonly z: number } | null, was: HeartId, stays: HeartId | null): HandZone {
  const under = at && areaUnder(isle, at)?.id
  return stays !== null ? { on: stays, out: !!under && under !== stays } : { on: under || was, out: false }
}

/** The zone whose least price stands on a tile of the tray: that of the zone in view, and for what is in his hand of the one it is for. (Over the breeding zone the safari's tray said "Keeper yard from $6.9M", and the hand asked $6.1M: island 5, 330.) */
export const pricedIn = (t: Tool, held: Tool | null, tray: HeartId, on: HeartId): HeartId => (sameTool(t, held) ? on : tray)

/** The zone a tool cannot leave: a house, a field or a trail that is there already is moved, enlarged and drawn where it is. An animal goes by road (`rehouse`). `begun`: the corner of a field is set, or a stretch of trail. */
export function keptIn(isle: Isle, t: Tool, tray: HeartId, on: HeartId, begun: boolean): HeartId | null {
  if (begun) return on
  // A yard for a hungry one feeds it from nowhere else.
  if (t.kind === 'building' && t.whom) return t.whom.area
  if (t.kind === 'move') return isle.areas.find((a) => a.id === t.from)?.site.pens.some((p) => p.id === t.id) ? null : t.from
  return (t.kind === 'range' && t.id !== null) || ('moving' in t && t.moving !== undefined) ? tray : null
}

/** Why a zone cannot have such a thing at all, having no house for it; null: it can. The garden and the rides are for any. */
export function noneThere(isle: Isle, there: AreaReading, t: Tool | SceneryKind | 'ride'): string | null {
  return typeof t === 'string' || hasHouseFor(there.area, t.kind) ? null : SAY.noneIn(t.kind === 'loop' ? 'loop' : 'net', areaName(isle, there.area.id))
}
