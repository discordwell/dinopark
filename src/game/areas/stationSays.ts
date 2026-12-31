/**
 * On a security station's card: how safe it makes the zone, and what it takes from the takings where that is more than guests like. In the money's table it "brought" less than nothing, and its
 * card spoke of its wages alone (e18 of the fifteen jobs, 2026-12-29).
 */
import { bringsOf } from '../../core/areas/eachBrings.ts'
import type { AreaReading } from '../../core/areas/reading.ts'
import type { Isle } from '../../core/areas/state.ts'
import { LIKED } from '../../core/areas/whyFew.ts'
import { esc, moneyDelta } from '../builder/panels.ts'

/** Beside a rating that is over it or under it. */
export const GUESTS_LIKE = `guests like ${LIKED[0]} to ${LIKED[1]}`
export const STATION_SAYS = {
  safety: (rating: number): string => `Safety ${rating}/10; ${GUESTS_LIKE}.`,
  tooSafe: (rating: number, m: number): string => `Too safe for some guests (${rating}/10): ${moneyDelta(m)} a month`,
} as const

/** From here up a zone is safer than guests like it best (data/areas.ts RATING.comfort). */
const SAFE = 6
export function stationSays(isle: Isle, a: AreaReading, id: number): string {
  const m = a.rating > SAFE && a.comfort < 1 ? bringsOf(isle, { area: a.area.id, kind: 'station', id })?.bringsM ?? 0 : 0
  return m <= -0.05 ? `<div class="n bad">${esc(STATION_SAYS.tooSafe(a.rating, m))}</div>` : `<div class="n">${esc(STATION_SAYS.safety(a.rating))}</div>`
}
