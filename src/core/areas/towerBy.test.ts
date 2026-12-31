/** jobs-3, c 37 to 90, 2026-12-29: no platform in the park saw three kinds, "Show me" led to one that saw two, and that an animal had to be moved, which and where, she worked out in some sixty clicks. */
import { expect, it } from 'vitest'
import { towerPlaces } from '../view/towerHand.ts'
import { areaAct, type AreaAct } from './acts.ts'
import { playIsle } from './play.ts'
import { readIsle } from './reading.ts'
import { lent } from './site.ts'
import { areaOf, type Isle } from './state.ts'
import { towerBy, type TowerBy } from './towerBy.ts'
import { landingZoo } from './zoo.ts'

const wayTo = (isle: Isle): TowerBy | null => { const steps = towerBy(isle, 'landing'); for (;;) { const s = steps.next(); if (s.done) return s.value } }
const actOf = ({ area, who, species, place: { corner, turn } }: TowerBy): AreaAct =>
  who === null ? { do: 'site', area, action: { type: 'pen', species, corner, turn, fence: 'wire' } } : 'crate' in who ? { do: 'uncrate', area, crate: who.crate, corner, turn }
    : who.from === area ? { do: 'site', area, action: { type: 'move', id: who.pen, corner, turn } } : { do: 'rehouse', area, from: who.from, pen: who.pen, corner, turn }
const stands = (isle: Isle): number => isle.areas.flatMap((a) => towerPlaces(lent(a, isle.day, isle.cashM))).filter((t) => t.priceM !== null).length

it('names the animal and the place that give a platform its third kind: fed there, at no loss, and one of his own before one that is for sale', () => {
  let named = 0, his = 0
  // On as many islands as it takes to have two such, one with an animal of his own.
  for (let seed = 1; seed <= 24 && (named < 2 || his < 1); seed++) {
    const isle: Isle = { ...playIsle(seed, landingZoo(seed), 'squares', 11, { breeds: 'none' }).isle, cashM: 1e5 }
    if (stands(isle) > 0) continue
    const way = wayTo(isle)
    if (!way) continue
    named++
    if (way.who) his++
    const out = areaAct(isle, actOf(way)), was = readIsle(isle)
    if (!out.ok) throw new Error(`island ${seed}: ${out.refusal.code}`)
    const now = readIsle(out.isle), pen = areaOf(out.isle, way.area)!.site.pens.find((p) => (way.who ? p.name === way.who.name : p.id === areaOf(isle, way.area)!.site.nextId))!
    expect(stands(out.isle), `island ${seed}`).toBeGreaterThan(0)
    expect(now.areas.find((a) => a.area.id === way.area)!.site.pens.find((p) => p.pen.id === pen.id)!.kept, `island ${seed}: ${pen.name} is fed`).toBe(true)
    expect(now.takesM - now.costsM, `island ${seed}`).toBeGreaterThan(was.takesM - was.costsM - 0.06)
  }
  expect([named > 1, his > 0]).toEqual([true, true])
}, 120_000)
