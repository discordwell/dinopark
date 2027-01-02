/** "2 zones are too dangerous, from $8.0M" in the Guests window put a security station into his hand over a zone that had no ground for one (2027-01-02). */
import { expect, it } from 'vitest'
import { TURNS } from '../frontback/park.ts'
import { firstWith, withPen } from '../testing/isleWith.ts'
import { largest, type Short } from '../view/whyGuests.ts'
import { areaAct, tryAct } from './acts.ts'
import { fitCorners } from './fits.ts'
import { moreFor } from './landActs.ts'
import { playIsle } from './play.ts'
import { ratingOf, readIsle } from './reading.ts'
import { roomHere } from './roomHere.ts'
import { LENT_M } from './site.ts'
import { areaOf, type Isle } from './state.ts'
import { LIKED, goesFrom, lossesOn } from './whyFew.ts'
import { landingZoo } from './zoo.ts'
import type { HeartId } from '../data/areas.ts'

const row = (isle: Isle): Short | undefined => largest(lossesOn(isle), new Proxy({}, { get: () => (who: readonly string[]) => who.join() }) as never).find((s) => s.key === 'danger')
const unsafe = (isle: Isle, id: HeartId): boolean => ratingOf(areaOf(isle, id)!) < LIKED[0]
/** Hunters behind wire till its guests are afraid, and keeper yards till no house stands there any more. */
function full(from: Isle, id: HeartId): Isle | null {
  let isle = from
  while (!unsafe(isle, id)) { if (areaOf(isle, id)!.site.pens.length > 9) return null; isle = withPen(isle, id, 'velociraptor') }
  for (const turn of TURNS) for (let corner: number | undefined; (corner = fitCorners(areaOf(isle, id)!, { building: true }, turn)[0]) !== undefined; ) {
    const out = areaAct(isle, { do: 'site', area: id, action: { type: 'building', kind: 'yard', corner, turn } })
    if (!out.ok) return null
    isle = out.isle
  }
  return isle
}

it('leads to the zone in which a station stands and brings guests, and where there is none to the list that says what makes room', () => {
  const seen = firstWith(11, (n) => {
    const { isle } = playIsle(n, landingZoo(n), 'squares', 8), rich: Isle = { ...isle, cashM: LENT_M }, open = rich.areas.find((a) => unsafe(rich, a.id))
    if (!open) return null
    for (const a of rich.areas) {
      if (a === open || a.site.pens.length < 2 || !moreFor(rich, a).length) continue
      let both: Isle | null = null
      try { both = full(rich, a.id) } catch { /* no pen more stands there */ }
      if (!both || readIsle(both).heldBy !== 'wanted') continue
      const of = readIsle(both).areas, costs = (id: HeartId): number => { const x = of.find((q) => q.area.id === id)!; return x.wanted * (1 / x.comfort - 1) }
      if (costs(a.id) > costs(open.id)) return { isle: both, no: a.id, yes: open.id }
    }
    return null
  }, 24, 'two zones too dangerous, the worse of them without ground for a house')
  // Both are counted, and the press goes to the one it helps.
  const is = row(seen.isle)!, to = goesFrom(is.to![0]!)
  expect(is).toMatchObject({ house: 'station', tray: 'houses' })
  expect(to.area).toBe(seen.yes)
  expect(TURNS.some((turn) => fitCorners(areaOf(seen.isle, to.area)!, { building: true }, turn).some((corner) => { const t = tryAct(seen.isle, { do: 'site', area: to.area, action: { type: 'building', kind: 'station', corner, turn, way: 'tunnel' } }); return t.ok && t.wanted > 0 }))).toBe(true)
  // The other alone: nothing is put into his hand, and the land its tile names is land for that zone, on which one stands.
  const safe: Isle = { ...seen.isle, areas: seen.isle.areas.map((a) => (a.id === seen.yes ? { ...a, ranges: [], site: { ...a.site, pens: a.site.pens.map((p) => ({ ...p, fence: 'electric' as const })) } } : a)) }, alone = row(safe)!
  expect(goesFrom(alone.to![0]!).area).toBe(seen.no)
  expect(alone.house).toBeUndefined()
  expect(alone.priceM).toBeUndefined()
  const no = roomHere(safe, areaOf(safe, seen.no)!, { building: true })!
  expect(no).toHaveProperty('nextM')
  const more = moreFor(safe, areaOf(safe, seen.no)!).flatMap((q) => { const out = areaAct(safe, { do: 'moreLand', area: seen.no, squares: [q] }); return out.ok ? [{ priceM: out.priceM, room: roomHere(out.isle, areaOf(out.isle, seen.no)!, { building: true }) === null }] : [] })
  expect(more.some((m) => m.room && Math.abs(m.priceM - (no as { nextM: number }).nextM) < 1e-6)).toBe(true)
}, 120_000)
