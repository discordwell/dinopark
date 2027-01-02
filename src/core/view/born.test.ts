/** R307: an animal the player bred comes out of the dark as it is by day, and the pack a bred hunter leads is of its blood. */
import { expect, it } from 'vitest'
import { lookOf, type Genes } from '../data/genes.ts'
import { cutArea } from '../areas/night.ts'
import { playIsle } from '../areas/play.ts'
import { landingZoo } from '../areas/zoo.ts'
import { withOneNight } from '../breach/oneNight.ts'
import { nightOf } from '../frontback/night.ts'
import { seedOf } from '../ids.ts'
import { wellBred } from '../testing/wellBred.ts'
import { referencePark } from '../testing/referenceParks.ts'
import { breachView } from './firstPersonView.ts'

const genes: Genes = { size: ['big', 'big'], marking: ['stripes', 'stripes'], crown: ['frill', 'frill'] }

it('gives every animal of a bred one\'s pen what it was born with, and the rest of its pack a little of it', () => {
  const { seed, park } = referencePark('exposed')
  const bred = { ...park, pens: park.pens.map((p) => ({ ...p, genes, coat: 'moss+rust' })) }
  const act = nightOf(bred, seedOf(seed)).act, seen = breachView(act, [])
  const plain = new Map(breachView(nightOf(park, seedOf(seed)).act, []).entities.map((e) => [e.key, e]))
  const born = seen.entities.filter((e) => e.traits)
  expect(born.length).toBeGreaterThan(2)
  const led = new Map<number, number>()
  for (const e of born) {
    const actor = act.breach.actors.find((a) => `actor:${a.id}` === e.key)
    const full = e.traits!.markings[0]!.n === 2
    if (actor && actor.pack !== null) led.set(actor.pack, (led.get(actor.pack) ?? 0) + Number(full))
    else expect(full).toBe(true)
    // Drawn as large as it was born.
    expect(e.scale / plain.get(e.key)!.scale).toBeCloseTo(full ? 1.18 : 1.09, 6)
    expect(seen.coats?.[e.key]).toBe(full ? 'moss+rust' : '+moss')
  }
  // One of each pack is the animal itself.
  expect(led.size).toBeGreaterThan(0)
  for (const n of led.values()) expect(n).toBe(1)
  const pen = act.level.animals.find((a) => a.pen !== null)!
  expect(born.some((e) => JSON.stringify(e.traits) === JSON.stringify(lookOf(pen.species, genes)))).toBe(true)
})

it('leads every pack strewn over an island\'s park with one of the bred hunters of its kind, whose own is met too', () => {
  const isle = wellBred(playIsle(5, landingZoo(5), 'sensible', 16).isle), act = cutArea(isle, 'landing')!.act
  const strewn = act.level.packs.filter((p) => p.cause.kind === 'scatter')
  expect(strewn.length).toBeGreaterThan(4)
  const born = new Map(breachView(act, []).entities.filter((e) => e.traits).map((e) => [e.key, e.traits!]))
  const met = new Set<string>()
  for (const p of strewn) {
    const [first, ...rest] = act.breach.actors.filter((a) => a.pack === p.id).map((a) => born.get(`actor:${a.id}`))
    const bred = act.level.animals.filter((a) => a.species === p.species).map((a) => JSON.stringify(lookOf(a.species, a.genes)))
    expect(bred).toContain(JSON.stringify(first))
    met.add(JSON.stringify(first))
    for (const r of rest) expect(r!.crowns.every((c) => c.n === 1) && r!.markings.every((m) => m.n === 1)).toBe(true)
  }
  // Every hunter he bred of those kinds leads one.
  expect(met.size).toBe(new Set(act.level.animals.filter((a) => strewn.some((p) => p.species === a.species)).map((a) => JSON.stringify(lookOf(a.species, a.genes)))).size)
}, 120_000)

it('shows the big one as it was bred from its first sight, at the shutters, and the one that eats the man outside', () => {
  const { seed, park } = referencePark('sprawling')
  const act = withOneNight(nightOf({ ...park, pens: park.pens.map((p) => ({ ...p, genes })) }, seedOf(seed)).act), { entities } = breachView(act, [])
  for (const key of ['opening:breaker', 'opening:eater']) expect(entities.find((e) => e.key === key)?.traits?.crowns, key).toEqual([expect.objectContaining({ what: 'frill', n: 2 })])
})

it('gives nothing to a park whose animals nobody bred', () => {
  const { seed, park } = referencePark('compact')
  expect(breachView(nightOf(park, seedOf(seed)).act, []).entities.some((e) => e.traits)).toBe(false)
})
