/**
 * On a security station's card: how safe it makes the zone, and what it takes from the takings where that is more than guests like. In the money's table it "brought" less than nothing, and its
 * card spoke of its wages alone (e18 of the fifteen jobs, 2026-12-29).
 */
import { bringsOf } from '../../core/areas/eachBrings.ts'
import type { AreaReading } from '../../core/areas/reading.ts'
import type { Isle } from '../../core/areas/state.ts'
import { LIKED } from '../../core/areas/whyFew.ts'
import { lostBy } from '../../core/areas/whyLoses.ts'
import { WHY_FEW } from '../../core/view/whyWords.ts'
import { esc, moneyDelta } from '../builder/panels.ts'

/** Beside a rating that is over it or under it. */
export const GUESTS_LIKE = `guests like ${LIKED[0]} to ${LIKED[1]}`
export const STATION_SAYS = {
  safety: (rating: number): string => `Safety ${rating}/10; ${GUESTS_LIKE}.`,
  tooSafe: (rating: number, m: number): string => `Too safe for some guests (${rating}/10): ${moneyDelta(m)} a month`,
} as const

/** From here up a zone is safer than guests like it best (data/areas.ts RATING.comfort). */
const SAFE = 6
/** The animals whose guests see it, by their names: that is what it costs then, and not that the zone is too safe for it. It stood in a tyrannosaurus's view, and "Too safe for some guests" was said of it (2027-01-02). */
export function seenBy(isle: Isle, a: AreaReading, id: number): readonly string[] {
  const seen = a.site.pens.filter((p) => p.spoiledBy.some((c) => a.area.site.owner[c] === id)).map((p) => p.pen.name), lost = seen.length && a.rating > SAFE ? lostBy(isle, { area: a.area.id, kind: 'station', id }) : []
  // Of a zone that is too safe as well, what takes more of them.
  return (lost.find((l) => l.why === 'safe')?.guests ?? 0) > (lost.find((l) => l.why === 'kind')?.guests ?? 0) ? [] : seen
}
export function stationSays(isle: Isle, a: AreaReading, id: number): string {
  const seen = seenBy(isle, a, id), m = seen.length || (a.rating > SAFE && a.comfort < 1) ? bringsOf(isle, { area: a.area.id, kind: 'station', id })?.bringsM ?? 0 : 0
  if (seen.length) return `<div class="n bad">${esc(WHY_FEW.works(seen))}${m <= -0.05 ? `: ${esc(`${moneyDelta(m)} a month`)}` : ''}</div>`
  return m <= -0.05 ? `<div class="n bad">${esc(STATION_SAYS.tooSafe(a.rating, m))}</div>` : `<div class="n">${esc(STATION_SAYS.safety(a.rating))}</div>`
}
