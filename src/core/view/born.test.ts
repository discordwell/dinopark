/** R307: an animal the player bred comes out of the dark as it is by day, and the pack a bred hunter leads is of its blood. */
import { expect, it } from 'vitest'
import { lookOf, type Genes } from '../data/genes.ts'
import { withWay } from '../breach/mapNight.ts'
import { nightOf } from '../frontback/night.ts'
import { seedOf } from '../ids.ts'
import { atTheDoor } from '../testing/cut.ts'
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
  const led = new Map<string, number>()
  for (const e of born) {
    const actor = act.breach.actors.find((a) => `actor:${a.id}` === e.key)
    const full = e.traits!.markings[0]!.n === 2
    if (actor && actor.pen === null) {
      const cause = act.level.packs.find((p) => p.id === actor.pack)!.cause
      const pen = String((cause as { readonly pen: number }).pen)
      led.set(pen, (led.get(pen) ?? 0) + Number(full))
    } else expect(full).toBe(true)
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

it('shows the big one as it was bred from its first sight, where the opening shows its kill', () => {
  const { seed, park } = referencePark('sprawling')
  const act = withWay(nightOf({ ...park, pens: park.pens.map((p) => ({ ...p, genes })) }, seedOf(seed)).act, 'map')
  const large = breachView(atTheDoor(act), []).entities.find((e) => e.key === 'opening:large')
  expect(large?.traits?.crowns).toEqual([expect.objectContaining({ what: 'frill', n: 2 })])
})

it('gives nothing to a park whose animals nobody bred', () => {
  const { seed, park } = referencePark('compact')
  expect(breachView(nightOf(park, seedOf(seed)).act, []).entities.some((e) => e.traits)).toBe(false)
})
