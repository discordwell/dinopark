/** 2026-12-29: the buyers' board said "Ida +$9.5M" and paid $10.5M, for the electric fence round her pen comes back with her; and of one with a name of his own the card promised that fence, whose place stays with it. */
import { expect, it } from 'vitest'
import { areaAct, penSellsM, sendsM, type AreaAct } from './acts.ts'
import { ownedOf } from './bred.ts'
import { fills } from './orders.ts'
import { playIsle } from './play.ts'
import { areaOf, type Isle, type Order } from './state.ts'
import { goneBefore } from './given.ts'
import { landingZoo } from './zoo.ts'
import { HATCHERY } from '../data/areas.ts'

const order: Order = { key: 7001, id: 'mask', whom: 'any', wants: [['marking', 'mask']] }
const does = (isle: Isle, act: AreaAct): Isle => { const out = areaAct(isle, act); if (!out.ok) throw new Error(`${act.do}: ${JSON.stringify(out.refusal)}`); return out.isle }
const paid = (isle: Isle, act: AreaAct): number => { const out = areaAct(isle, act); if (!out.ok) throw new Error(`${act.do}: ${JSON.stringify(out.refusal)}`); return -out.priceM }

it('what a sale says beforehand is what it pays: with a wire fence, a strong one, one that has a name of his own, out of a crate and out of a field', () => {
  const played = playIsle(7, landingZoo(7), 'squares', 11, { breeds: 'none' }).isle
  const masked = { ...played, cashM: 1e4, areas: played.areas.map((a) => ({ ...a, site: { ...a.site, pens: a.site.pens.map((p) => ({ ...p, fence: 'wire' as const, genes: { ...p.genes, marking: ['mask', 'mask'] as const } })) } })), bred: { ...played.bred, orders: [order] } }
  const [, strong, named, crated, loose] = masked.areas[0]!.site.pens, area = masked.areas[0]!.id, field = masked.areas.find((a) => a.ranges.length)!
  const acts: readonly AreaAct[] = [
    ...[strong!, named!, crated!, loose!].map((p): AreaAct => ({ do: 'site', area, action: { type: 'fence', id: p.id, fence: 'electric' } })), { do: 'site', area, action: { type: 'rename', id: named!.id, name: 'Marigold' } },
    { do: 'crate', area, pen: crated!.id }, { do: 'carry', area: field.id, from: area, pen: loose!.id, into: { range: field.ranges[0]!.id } },
  ]
  const isle = acts.reduce(does, masked), kinds = new Set<string>()
  for (const who of ownedOf(isle, HATCHERY.growDays)) {
    if (fills(order, who) !== 1 || (who.at.kind === 'young' && !who.at.grown)) continue
    kinds.add(who.at.kind)
    expect(paid(isle, { do: 'send', order: order.key, from: who.at }), `${who.name} to a buyer`).toBeCloseTo(sendsM(isle, order, who, 1), 9)
    if (who.at.kind !== 'pen') continue
    const { site } = areaOf(isle, who.at.area)!, id = who.at.pen, pen = site.pens.find((p) => p.id === id)!
    expect(paid(isle, { do: 'site', area: who.at.area, action: { type: 'sell', id, back: true, to: { kind: 'park', nth: goneBefore(isle, 'park') } } }), `${who.name} from its card`).toBeCloseTo(penSellsM(site, pen), 9)
  }
  expect([...kinds].sort()).toEqual(expect.arrayContaining(['crate', 'pen', 'range']))
}, 120_000)
