/** Why not more guests come to the island (e12 of the fifteen jobs, 2026-12-29: "434 rooms, only 282 guests want to come", and nothing about any one thing): what a row costs is what comes back once it is mended. */
import { describe, expect, it } from 'vitest'
import { PLANES } from '../data/areas.ts'
import { FB_FENCE } from '../data/frontBack.ts'
import { TURNS } from '../frontback/park.ts'
import { screenFor } from '../frontback/screen.ts'
import { fitCorners } from './fits.ts'
import { firstWith } from '../testing/isleWith.ts'
import { largest, type Loss } from '../view/whyGuests.ts'
import { areaAct, tryAct } from './acts.ts'
import { playIsle } from './play.ts'
import { readIsle } from './reading.ts'
import { areaOf, type Isle } from './state.ts'
import { goesFrom, goesTo, islePurse, lossesOn, pensOn } from './whyFew.ts'
import { landingZoo } from './zoo.ts'

const isle = playIsle(7, landingZoo(7), 'squares', 20).isle, rich: Isle = { ...isle, cashM: 1e6 }

describe('why not more guests come to the island', () => {
  it('counts for staff areas in view what a hedge between brings', () => {
    let mended = 0
    for (const l of lossesOn(isle)) {
      if (l.why !== 'works') continue
      const { area, id } = goesFrom(l.to!), put = screenFor(areaOf(isle, area)!.site, id)
      const out = put && tryAct(rich, { do: 'site', area, action: put })
      if (!out?.ok) continue
      mended++
      expect(out.wanted, l.who!).toBeGreaterThan(l.guests * 0.7)
      expect(out.wanted, l.who!).toBeLessThan(l.guests * 1.5 + 0.5)
    }
    expect(mended).toBeGreaterThan(0)
  })

  it('names rooms alone while they are what holds everybody back, and seats after them', () => {
    const few: Isle = { ...isle, areas: isle.areas.map((a) => ({ ...a, resorts: a.resorts.filter((h) => h.given) })) }, r = readIsle(few), all = lossesOn(few)
    expect(r.heldBy).toBe('beds')
    expect(all.every((l) => ['beds', 'empty', 'seats'].includes(l.why))).toBe(true)
    expect(all.filter((l) => l.why !== 'seats').reduce((n, l) => n + l.guests, 0)).toBeCloseTo(Math.min(r.wanted, r.seats) - r.rooms, 6)
  })
  // 2027-01-02: "Empty rooms in noisy hotels +6" led to a house with no quieter ground, and while it stood there nothing was said of a new one, which would have brought as many.
  it('names a house with empty rooms only where moving it fills some, and the rooms that are wanting else', () => {
    // One house alone beside those that came with the land, here and there: now it has a quieter place to go, now none.
    let moved = 0, built = 0
    const bare: Isle = { ...isle, cashM: 1e6, areas: isle.areas.map((a) => ({ ...a, resorts: a.resorts.filter((h) => h.given) })) }
    for (const a of bare.areas) for (const turn of TURNS) for (const corner of fitCorners(a, { resort: true }, turn).filter((_, i) => i % 12 === 0)) {
      const at = tryAct(bare, { do: 'resort', area: a.id, corner, turn })
      if (!at.ok || at.after.heldBy !== 'beds' || !at.after.areas.some((x) => x.resorts.some((q) => !q.resort.given && q.beds - q.rooms > 2))) continue
      const rows = lossesOn(at.isle).filter((l) => l.guests >= 0.5), empty = rows.find((l) => l.why === 'empty'), r = at.after
      if (!empty) { built++; expect(rows.find((l) => l.why === 'beds')?.guests).toBeCloseTo(Math.min(r.wanted, r.seats) - r.rooms, 6); continue }
      moved++
      const { area, id } = goesFrom(empty.to!)
      expect(TURNS.some((t) => fitCorners(areaOf(at.isle, area)!, { resort: true }, t, id).some((c) => { const to = tryAct({ ...at.isle, cashM: 1e6 }, { do: 'resort', area, corner: c, turn: t, moving: id }); return to.ok && to.rooms >= 1 }))).toBe(true)
    }
    expect(built).toBeGreaterThan(0)
  }, 60_000)

  // "Too few plane seats +5" opened the list of houses, where the planes lay among eight others, and with none larger to be had it led there as well (2026-12-31).
  it('leads from seats to the larger planes, with their price, and nowhere where there are none', () => {
    const seats = (planes: number): Loss | undefined => { const { host: _, ...own } = isle, on: Isle = { ...own, planes }; return readIsle(on).heldBy === 'seats' ? lossesOn(on).find((l) => l.why === 'seats') : undefined }
    expect(seats(0)).toMatchObject({ house: 'planes', tray: 'houses', priceM: PLANES.bigger[0].priceM })
    // As many as there are, and more who want to come than they carry.
    const none = lossesOn({ ...isle, planes: PLANES.bigger.length }).find((l) => l.why === 'seats')
    expect(none?.house).toBeUndefined()
    expect(none?.tray).toBeUndefined()
  })

  // As in the zoo (player a, 2026-12-30): by the purse of that very day it named one that brought less than what he could have at the month's end.
  it('names the animal he can have by the end of the month', () => {
    const { row, then } = firstWith(7, (n) => {
      const it = n === 7 ? isle : playIsle(n, landingZoo(n), 'squares', 12).isle, { monthM } = islePurse(it), of = (cashM: number, nights = it.nights): Loss | undefined => lossesOn({ ...it, cashM, nights }).find((l) => l.species)
      const row = of(8), today = of(8, []), then = of(8 + (monthM ?? 0), [])
      return monthM !== null && row && today && then && today.guests < then.guests ? { row, then } : null
    })
    expect(row).toEqual(then)
  })

  // isle-1 and isle-3: "11 guests keep away: the landing is too safe to be a thrill" stood for a week after two were carried off there.
  it('does not call a zone too safe while people talk of somebody hurt', () => {
    const a = isle.areas.find((x) => x.site.pens.length > 2)!, site = { ...a.site, pens: a.site.pens.map((p) => ({ ...p, fence: 'electric' as const })) }
    expect(FB_FENCE.electric.priceM).toBeGreaterThan(0)
    let safe: Isle = { ...rich, areas: rich.areas.map((x) => (x === a ? { ...a, site, ranges: [] } : x)) }
    for (let n = 0, corner = 0; n < 2 && corner < 600; corner++) { const out = areaAct(safe, { do: 'site', area: a.id, action: { type: 'building', kind: 'station', corner, turn: 'south' } }); if (out.ok) { safe = { ...out.isle, cashM: 1e6 }; n++ } }
    const dull = (hurt: boolean): boolean => lossesOn(safe, hurt).some((l) => l.why === 'dull')
    expect(readIsle(safe).areas.find((x) => x.area.id === a.id)!.rating).toBeGreaterThan(7)
    expect([dull(false), dull(true)]).toEqual([true, false])
  })

  it('has the three largest and one more that he can pay for, those with a price he can pay first and each by its guests, and all his pens in the list, fewest stars first', () => {
    const rows = largest(lossesOn(isle), new Proxy({}, { get: () => (who: readonly string[]) => who.join() }) as never), pens = pensOn(isle)
    expect(rows.length).toBeGreaterThan(0)
    expect(rows.length).toBeLessThanOrEqual(4)
    expect(rows).toEqual([...rows].sort((a, b) => Number(a.priceM === undefined) - Number(b.priceM === undefined) || b.guests - a.guests))
    expect(pens).toHaveLength(isle.areas.reduce((n, a) => n + a.site.pens.length, 0))
    expect(pens.map((p) => p.stars)).toEqual(pens.map((p) => p.stars).sort((a, b) => a - b))
    for (const p of pens) expect(goesTo(goesFrom(p.to))).toBe(p.to)
  })
})
