/** 2026-12-29: "Move to another zone" showed the best place in the zone the animal came from, and named no other; and what became of the fence that was paid for round its pen nobody could say. */
import { expect, it } from 'vitest'
import { areaAct, type AreaAct } from './acts.ts'
import { fenceM } from './empty.ts'
import { takenUp } from './newPairs.ts'
import { ownedOf } from './bred.ts'
import { playIsle } from './play.ts'
import { readIsle } from './reading.ts'
import { looseIn } from './roamers.ts'
import { areaOf, type Isle } from './state.ts'
import { takersOf, type Takers } from './takers.ts'
import { lastStep, takenBack } from './undo.ts'
import { landingZoo } from './zoo.ts'
import { HATCHERY, type HeartId } from '../data/areas.ts'

const does = (isle: Isle, act: AreaAct): Isle => { const out = areaAct(isle, act); if (!out.ok) throw new Error(`${act.do}: ${JSON.stringify(out.refusal)}`); return out.isle }
const played = (seed: number): Isle => ({ ...playIsle(seed, landingZoo(seed), 'squares', 11, { breeds: 'none' }).isle, cashM: 1e4 })
function takers(isle: Isle, from: HeartId, pen: number): Takers {
  const who = ownedOf(isle, HATCHERY.growDays).find((o) => o.at.kind === 'pen' && o.at.area === from && o.at.pen === pen)!
  const steps = takersOf(isle, from, { over: (id) => takenUp(isle, who, id)!.hand, field: (area, range) => ({ do: 'carry', area, from, pen, into: { range } }), empty: (area, empty) => ({ do: 'carry', area, from, pen, into: { empty } }) })
  for (;;) { const s = steps.next(); if (s.done) return s.value }
}

it('takes an animal to a zone that is another than its own, and it is fed there; every zone it names takes it', () => {
  let best = 0, fields = 0
  for (const seed of [3, 7]) {
    const isle = played(seed)
    for (const a of isle.areas) for (const p of a.site.pens.slice(0, 3)) {
      const t = takers(isle, a.id, p.id), said = `${p.name} of ${a.id}, island ${seed}`
      expect(t.zones, said).not.toContain(a.id)
      if (t.best) {
        best++
        expect(t.zones, said).toContain(t.best.area)
        const now = does(isle, { do: 'rehouse', area: t.best.area, from: a.id, pen: p.id, corner: t.best.place.corner, turn: t.best.place.turn })
        expect(readIsle(now).areas.find((x) => x.area.id === t.best!.area)!.site.pens.find((x) => x.pen.name === p.name)!.kept, said).toBe(true)
      }
      for (const id of t.zones) for (const r of areaOf(isle, id)!.ranges) if (areaAct(isle, { do: 'carry', area: id, from: a.id, pen: p.id, into: { range: r.id } }).ok) fields++
    }
  }
  expect(Math.min(best, fields)).toBeGreaterThan(2)
}, 120_000)

it('set down in a field in one click it costs one crate, its fence is paid back, and Z has it home again behind it', () => {
  const isle = played(7), id = isle.areas.find((a) => a.ranges.length)!.id, range = areaOf(isle, id)!.ranges[0]!.id
  const at = isle.areas.flatMap((a) => a.site.pens.map((p) => ({ area: a.id, p }))).find(({ area, p }) => areaAct(isle, { do: 'carry', area: id, from: area, pen: p.id, into: { range } }).ok)!
  const wired = areaOf(isle, at.area)!.site.pens.find((p) => p.id === at.p.id)!.fence === 'wire', strong = wired ? does(isle, { do: 'site', area: at.area, action: { type: 'fence', id: at.p.id, fence: 'electric' } }) : isle
  const act: AreaAct = { do: 'carry', area: id, from: at.area, pen: at.p.id, into: { range } }, out = does(strong, act), loose = looseIn(areaOf(out, id)!).find((l) => l.who.name === at.p.name)!
  expect(strong.cashM - out.cashM).toBeCloseTo(1 - fenceM('electric'), 6)
  expect([loose.who.fence, loose.who.strong]).toEqual([undefined, true])
  expect(out.crates).toEqual(strong.crates)
  const done = [{ act, before: strong }], back = takenBack(done, lastStep(done), strong.day)!
  expect(areaOf(back.isle, at.area)!.site.pens.find((p) => p.id === at.p.id)!.fence).toBe('electric')
  // And sold out of the field it brings what one out of its crate does.
  const sale: AreaAct = { do: 'sellLoose', area: id, id: loose.who.id }, sold = does(out, sale), crated = does(out, { do: 'fetchHome', area: id, id: loose.who.id })
  expect(sold.cashM - out.cashM).toBeCloseTo(does(crated, { do: 'sellCrate', crate: crated.crates.at(-1)!.key }).cashM - crated.cashM, 6)
  expect(looseIn(areaOf(sold, id)!).some((l) => l.who.name === at.p.name)).toBe(false)
  expect(lastStep([{ act: sale, before: out }])).toBe(0)
}, 60_000)
