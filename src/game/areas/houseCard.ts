/**
 * The small window of a house a zone came with, which has no other: its name as the night's map has it, what it is for, and a button to where its business is done (2026-12-29: whoever looked for the riding trail
 * clicked on the stable, and whoever had an egg on the hall it lay in).
 */
import { HEART_NAMES } from '../../core/paper/heartNames.ts'
import { heartOf, type PieceKind } from '../../core/data/areas.ts'
import type { Area } from '../../core/areas/state.ts'
import { esc } from '../builder/panels.ts'
import type { Inspect } from './areasUi.ts'
import { SAY, SHELF_NAME } from './areasWords.ts'
import { USE_SAYS } from './landWords.ts'

/** Where its business is done: the trail, or the tray of this name. */
type Goes = { readonly to: 'trail' | 'range' | 'net' | 'build'; readonly says: string }
interface House { readonly says: string; readonly goes: Goes }
const TRAIL: House = { says: USE_SAYS.stables, goes: { to: 'trail', says: SAY.trail } }, FIELDS: Goes = { to: 'range', says: SHELF_NAME.range }
/** Those of a breeding zone all have the window of its hall, a hotel that of a resort. */
export const OF_THE_HALL = ['nestHouse', 'incubator', 'nursery', 'silo'] as const satisfies readonly PieceKind[]
const isOfHall = (what: PieceKind): what is (typeof OF_THE_HALL)[number] => (OF_THE_HALL as readonly PieceKind[]).includes(what)
const HOUSES: Readonly<Record<Exclude<PieceKind, 'hotel' | (typeof OF_THE_HALL)[number]>, House>> = {
  barn: TRAIL, rideYard: TRAIL, treats: TRAIL, lodge: { says: 'For hunters.', goes: FIELDS }, gunRoom: { says: 'For hunters.', goes: FIELDS }, jeepYard: { says: USE_SAYS.safari, goes: FIELDS },
  gorge: { says: USE_SAYS.aviary, goes: { to: 'net', says: SHELF_NAME.net } }, strip: { says: 'Guests land here.', goes: { to: 'build', says: SAY.planes } },
}

/** What stands there under this key; undefined: nothing that came with the zone. */
export const houseBy = (area: Area, key: string): ReturnType<typeof heartOf>['pieces'][number] | undefined => heartOf(area).pieces.find((p) => p.key === key)
/** The window of a house a zone came with. */
export function houseWindow(area: Area, key: string): Inspect | null {
  const p = houseBy(area, key), given = area.resorts.find((r) => r.given)
  return !p ? null : isOfHall(p.what) ? { kind: 'nursery', id: 0 } : p.what === 'hotel' && given ? { kind: 'resort', id: given.id } : { kind: 'heart', key }
}
/** `x`: the button that shuts it. */
export function houseHtml(area: Area, key: string, x: string): string {
  const p = houseBy(area, key)
  if (!p || p.what === 'hotel' || isOfHall(p.what)) return ''
  const { says, goes } = HOUSES[p.what]
  return `<div class="h"><b>${esc(HEART_NAMES[p.what]!)}</b>${x}</div><div>${esc(says)}</div><div class="r"><button data-a="house" data-v="${goes.to}">${esc(goes.says)} &#9656;</button></div>`
}
