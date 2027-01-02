/** The animal he would want, from the first day on (playtest day-4, 2026-12-26). D148: "Why did it take until day 10 of the island to show me this?!" D155: "one egg in four, then one in sixteen", and he never learned why. */
import { describe, expect, it } from 'vitest'
import { areaAct, landIsle } from '../../core/areas/acts.ts'
import { canHave, mayChoose, nextStep } from '../../core/areas/goal.ts'
import { hasGround } from '../../core/areas/newPairs.ts'
import { bestOf } from '../../core/areas/places.ts'
import { playIsle } from '../../core/areas/play.ts'
import { landingZoo } from '../../core/areas/zoo.ts'
import type { SpeciesId } from '../../contract/park.ts'
import { thingsReady } from '../../core/areas/pace.ts'
import { readIsle } from '../../core/areas/reading.ts'
import type { Isle, Want } from '../../core/areas/state.ts'
import { squareAt } from '../../core/data/squares.ts'
import { firstWith } from '../../core/testing/isleWith.ts'
import { COPIES, DRAWN, type Copy, type Genes } from '../../core/data/genes.ts'
import { goalHtml, wishSignHtml } from './breedUi.ts'
import { youngTab } from './broodUi.ts'
import { stepSays } from './breedWords.ts'

const KEVZILLA: Want = { species: 'tyrannosaurus', name: 'Kevzilla', genes: { crown: ['horns', 'horns'], marking: ['stripes', 'stripes'] } }

describe('what he breeds toward', () => {
  const bare = { ...landIsle(4, { cashM: 0, crates: [] }), cashM: 200 }, bought = areaAct(bare, { do: 'zone', use: 'hatchery', squares: [squareAt(3, 2), squareAt(4, 2), squareAt(5, 2)] })
  if (!bought.ok) throw new Error(JSON.stringify(bought.refusal))
  const { isle } = bought, zone = readIsle(isle).areas.find((a) => a.brood)!
  const use = { near: () => '', spare: () => [], calls: () => false, looks: () => null, month: () => 'May', pages: () => false, rests: () => null }

  it('can be chosen from the day his breeding zone is bought, before there is an egg, and first of all in the zone’s list', () => {
    expect([mayChoose(bare), mayChoose(isle)]).toEqual([false, true])
    const list = youngTab(zone, use, [], goalHtml(null, () => null))
    expect(list.indexOf('data-b="want"')).toBeGreaterThan(0)
    expect(list.indexOf('data-b="want"')).toBeLessThan(list.indexOf('Breeding pairs'))
    expect(goalHtml(KEVZILLA, () => null)).toContain('Kevzilla')
  })
  it('is asked for by nobody: not on the zone’s sign, and by no voice, even when the first has hatched', () => {
    expect(wishSignHtml(null, () => null)).toBe('')
    expect(wishSignHtml(KEVZILLA, () => null)).toContain('Kevzilla')
    const hatched = { ...isle, bred: { ...isle.bred, kin: [{ k: 1, name: 'Pebble', species: 'triceratops', of: [2, 3], born: 0 } as unknown as Isle['bred']['kin'][number]] } }
    expect(thingsReady(hatched, zone.area.id) as readonly string[]).not.toContain('want')
  })
})

it('says what to do now with one number, and the steps after it only for whoever presses for them', () => {
  const both: Genes = { crown: ['horns', null], marking: ['stripes', null] }
  const isle = landIsle(1, { cashM: 100, crates: [{ species: 'tyrannosaurus', name: 'Sprout', genes: both }, { species: 'tyrannosaurus', name: 'Moss', genes: both }] })
  const alone = stepSays(nextStep(isle, { ...KEVZILLA, genes: { crown: ['horns', 'horns'] } }), 'tyrannosaurus', false), whole = stepSays(nextStep(isle, KEVZILLA), 'tyrannosaurus', false)
  expect(alone).toEqual({ wants: '', now: 'Breed Sprout with Moss: 1 egg in 4.', then: [] })
  expect(whole.now).toMatch(/^Breed Sprout with Moss/)
  expect(whole.now.match(/\d+ egg in \d+/g)).toHaveLength(1)
  expect(whole.then.length).toBeGreaterThan(0)
})

/**
 * 2027-01-02: a white triceratops. "The lab can make one", only in an egg that lay there, and he had one animal; "Room for a mate." over a zone of two plots, where a triceratops lays on three; and "Pair them" for two of whom the one
 * had no room beside the other. After $114.8M there was none.
 */
describe('a wish says before the first million what it takes', () => {
  const white: Want = { species: 'triceratops', name: 'Ghost', genes: { coat: ['ash', 'ash'] } }, squares = [squareAt(3, 2), squareAt(4, 2), squareAt(5, 2)]
  const on = (n: number, seed = 2): Isle => { const bare: Isle = { ...landIsle(seed, { cashM: 0, crates: [{ species: 'triceratops', name: 'Bruno', genes: {} }] }), cashM: 900 }, out = areaAct(bare, { do: 'zone', use: 'hatchery', squares: squares.slice(0, n) }); if (!out.ok) throw new Error(JSON.stringify(out.refusal)); return { ...out.isle, cashM: 900 } }
  const seek = <T,>(steps: Generator<void, T>): T => { for (;;) { const s = steps.next(); if (s.done) return s.value } }
  const holds = (isle: Isle, species: SpeciesId, id = isle.areas.at(-1)!.id): number | undefined => { return seek(bestOf(isle, id, { part: { pen: species }, ignore: -1, act: (area, corner, turn) => ({ do: 'site', area, action: { type: 'pen', species, corner, turn, fence: 'wire' } }) }, 20, null, true))?.way.mate }

  it('which two: a mate for the one he has comes before the egg that the lab adds to', () => {
    const step = nextStep(on(3), white)
    expect(step).toMatchObject({ kind: 'two', have: { name: 'Bruno' }, besides: { copy: 'ash', from: 'jar' } })
    const { now, then } = stepSays(step, 'triceratops', true)
    expect(now).toBe('Bruno needs a mate: buy a triceratops.')
    expect(then).toEqual(['From an egg the lab can make one that has some white.'])
  })
  it('and how much land: room for a mate is where a pair can breed then, and nowhere else', () => {
    // Where the ground itself has room for two of them on either, by a smaller kind that lays on two plots.
    const [two, three] = firstWith(2, (n) => { const of = [on(2, n), on(3, n)] as const; return holds(of[0], 'gallimimus') === 1 && holds(of[1], 'triceratops') === 1 ? of : null }, 8, 'room for two of a kind in a breeding zone')
    expect(holds(two, 'triceratops')).toBe(0)
    const who = two.crates[0]!.who ?? null
    expect([two, three].map((isle) => seek(hasGround(isle, 'triceratops', who)))).toEqual([false, true])
  })
  it('nor where the nursery has as many pairs as it takes', () => {
    const full = (isle: Isle) => readIsle(isle).areas.filter((a) => a.brood && a.brood.pairs.filter((p) => p.lays).length >= a.brood.holds.nests)
    // Zoo 11 has ground beside them for two more, and had said that there is room.
    const isle = firstWith(11, (n) => { const now = playIsle(n, landingZoo(n), 'squares', 8).isle; return full(now).length ? { ...now, cashM: 900 } : null }, 12, 'a nursery with as many pairs as it takes')
    for (const a of full(isle)) expect(holds(isle, 'gallimimus', a.area.id)).toBe(0)
  }, 60_000)
  it('and offers nothing that can never be had: a belly that glows comes to the lab from one order alone', () => {
    const isle = on(3), jar = { trait: 'glow', copy: 'pale', of: null } as const
    expect(canHave(isle, 'triceratops', ['glow', 'pale'])).toBe(false)
    expect(canHave({ bred: { ...isle.bred, jars: [jar] } }, 'triceratops', ['glow', 'pale'])).toBe(true)
    for (const t of DRAWN) for (const c of COPIES[t] as readonly Copy[]) expect(canHave(isle, 'triceratops', [t, c]), c).toBe(true)
  })
})
