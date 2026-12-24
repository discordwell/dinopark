/** isle-4b, 2026-12-23, days 3 to 5 of the island: saving for the stables, "a bit empty". While he saves there is something of his own to do that costs little, and it can be done. */
import { expect, it } from 'vitest'
import { savesNow, smallThings } from './idle.ts'
import { playIsle } from './play.ts'
import { areaAct } from './acts.ts'
import { areaOf, nextArea } from './state.ts'
import { landingZoo } from './zoo.ts'

it('names a pen as pens come, a coat or a walk with nothing by it, each of which he can change with next to no money', () => {
  const played = playIsle(3, landingZoo(3), 'sensible', 3).isle, isle = { ...played, crates: [], cashM: 1 }
  expect(savesNow(isle)).toBe(true)
  expect(savesNow({ ...isle, cashM: nextArea(isle)!.priceM + 1 })).toBe(false)
  const small = smallThings(isle, 'landing')
  expect(small.length).toBeGreaterThan(1)
  for (const s of small) if (s.kind === 'pen') {
    const out = areaAct(isle, { do: 'site', area: s.area, action: { type: 'dress', id: s.pen, look: { fence: 1, ground: 1, plants: 1, sign: 1 } } })
    expect(out.ok && out.priceM).toBe(0)
    // Done, it is not named again.
    if (out.ok) expect(smallThings(out.isle, 'landing')).not.toContainEqual(s)
  } else if (s.kind === 'coat') expect(areaOf(isle, s.area)!.site.pens.find((p) => p.id === s.pen)!.coat).toBeUndefined()
}, 120_000)
