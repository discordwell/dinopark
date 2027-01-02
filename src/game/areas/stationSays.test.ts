/** The money's table said that a security station brings less than nothing, and its card not why (e18 of the fifteen jobs, 2026-12-29): the card has the table's number, and only where guests find the zone too safe. */
import { expect, it } from 'vitest'
import { areaAct } from '../../core/areas/acts.ts'
import { bringsOf } from '../../core/areas/eachBrings.ts'
import { playIsle } from '../../core/areas/play.ts'
import { readIsle } from '../../core/areas/reading.ts'
import type { Isle } from '../../core/areas/state.ts'
import { landingZoo } from '../../core/areas/zoo.ts'
import { moneyDelta } from '../builder/panels.ts'
import { WHY_FEW } from '../../core/view/whyWords.ts'
import { STATION_SAYS, seenBy, stationSays } from './stationSays.ts'

it('says what too much safety takes, by the same number as the table', () => {
  const isle: Isle = { ...playIsle(7, landingZoo(7), 'squares', 14).isle, cashM: 1e6 }
  let some = 0, plain = 0, view = 0
  for (const { id } of isle.areas) for (const fence of ['wire', 'electric'] as const) for (const from of [0, 300]) {
    const bare = { ...isle, areas: isle.areas.map((a) => (a.id !== id ? a : { ...a, site: { ...a.site, pens: a.site.pens.map((p) => ({ ...p, fence })) } })) }
    const out = Array.from({ length: 600 - from }, (_, corner) => corner + from).map((corner) => areaAct(bare, { do: 'site', area: id, action: { type: 'building', kind: 'station', corner, turn: 'south' } })).find((o) => o.ok)
    if (!out?.ok) continue
    const a = readIsle(out.isle).areas.find((x) => x.area.id === id)!, station = a.area.site.buildings.filter((b) => b.kind === 'station').at(-1)!, m = bringsOf(out.isle, { area: id, kind: 'station', id: station.id })!.bringsM
    const says = stationSays(out.isle, a, station.id)
    // One that stands in an animal's view costs its guests, and it was the safety that was blamed (2027-01-02).
    const seen = seenBy(out.isle, a, station.id)
    if (seen.length) { view++; expect(says).toContain(WHY_FEW.works(seen)); expect(says).not.toContain('safe'); if (m <= -0.05) expect(says).toContain(moneyDelta(m)) } else if (a.rating > 6 && m <= -0.05) { some++; expect(says).toContain(STATION_SAYS.tooSafe(a.rating, m)); expect(says).toContain(moneyDelta(m)) } else { plain++; expect(says).toContain(STATION_SAYS.safety(a.rating)) }
  }
  expect(Math.min(some, plain, view)).toBeGreaterThan(0)
}, 120_000)
