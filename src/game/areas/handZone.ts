/**
 * Which of his zones the thing in his hand is for (far-faults 696): the one under the pointer, whichever zone's tray he took it from. Zones are small and reach into each other's frames, so the
 * land he points at is often the next zone's; what fits there, what it costs and what a click does are asked of that one. The tray and the picture stay with the zone in view.
 */
import type { AreaReading } from '../../core/areas/reading.ts'
import { areaName, areaUnder, type Isle } from '../../core/areas/state.ts'
import type { HeartId } from '../../core/data/areas.ts'
import type { SceneryKind } from '../../core/data/scenery.ts'
import type { HeldOver } from '../../core/view/heldOver.ts'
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

/**
 * It goes over into another zone of his where the pointer comes to rest on that one's ground, or presses there; what he only goes over is not asked (core/view/heldOver.ts). `restsOn`: the zone he rested over last; `on`: the one it is for; `under`: the
 * one under the pointer. `crosses`: he goes over another than he has rested on. Its card and its signs are `written` for the zone it was held over in the open, and with the pointer on them it is for that one, whatever he rested over on the way.
 */
export function zoneRested(restsOn: HeartId, on: HeartId, under: HeartId | null | undefined, held: Pick<HeldOver, 'rests' | 'going'> | null, pressed: boolean, written: HeartId = on): { readonly restsOn: HeartId; readonly crosses: boolean } {
  const now = under && (under === on || pressed || held?.rests) ? under : !under && held?.going ? written : restsOn
  return { restsOn: now, crosses: !!under && under !== now }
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
