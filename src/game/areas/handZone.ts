/**
 * Which of his zones the thing in his hand is for (far-faults 696): the one under the pointer, whichever zone's tray he took it from. Zones are small and reach into each other's frames, so the
 * land he points at is often the next zone's; what fits there, what it costs and what a click does are asked of that one. The tray and the picture stay with the zone in view.
 */
import type { AreaReading } from '../../core/areas/reading.ts'
import { areaName, areaUnder, type Isle } from '../../core/areas/state.ts'
import type { HeartId } from '../../core/data/areas.ts'
import type { SceneryKind } from '../../core/data/scenery.ts'
import { SAY } from './areasWords.ts'
import { ANIMALS_FOR, tabsOf, type Tab, type Tool } from './areasUi.ts'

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

/** The zone a tool cannot leave: a house, a field or a trail that is there already is moved, enlarged and drawn where it is. An animal goes by road (`rehouse`). `begun`: the corner of a field is set, or a stretch of trail. */
export function keptIn(isle: Isle, t: Tool, tray: HeartId, on: HeartId, begun: boolean): HeartId | null {
  if (begun) return on
  if (t.kind === 'move') return isle.areas.find((a) => a.id === t.from)?.site.pens.some((p) => p.id === t.id) ? null : t.from
  return (t.kind === 'range' && t.id !== null) || ('moving' in t && t.moving !== undefined) ? tray : null
}

/** The tab its tray would have to have there; null: every zone's has it. */
const tabOf = (t: Tool | SceneryKind | 'ride'): Extract<Tab, 'loop' | 'net' | 'garden' | 'rides'> | null =>
  t === 'ride' ? 'rides' : typeof t === 'string' ? 'garden' : t.kind === 'loop' ? 'loop' : t.kind === 'mast' || t.kind === 'lookout' ? 'net' : null
/** Why a zone cannot have such a thing at all, where its own tray has none of the kind; null: it can. */
export function noneThere(isle: Isle, there: AreaReading, t: Tool | SceneryKind | 'ride'): string | null {
  const tab = tabOf(t), zone = areaName(isle, there.area.id)
  if (tab === null || tabsOf(isle, there).includes(tab)) return null
  return tab === 'garden' ? SAY.noneIn.animals(zone, ANIMALS_FOR.garden) : tab === 'rides' ? SAY.noneIn.animals(zone, ANIMALS_FOR.rides(there)) : SAY.noneIn.kind(tab, zone)
}
