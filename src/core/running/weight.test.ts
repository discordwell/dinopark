/** The owner, 2026-12-27: the dead weigh on the visitors by whose fault they were; the animal that killed is a Maneater; after two separate escapes with a death it is put down. */
import { describe, expect, it } from 'vitest'
import { MANEATER, MONTH_TICKS, TOLD, WEIGHT, type Fault } from '../data/breaks.ts'
import { commander } from '../control/commanders.ts'
import { playEscape } from '../control/escape.ts'
import { afterEscape, resultOf, type EscapeResult } from '../control/result.ts'
import type { Case, Death } from '../control/state.ts'
import { emptyOf } from '../frontback/left.ts'
import { penById, type FbPark } from '../frontback/park.ts'
import { BACK_HOME, MANEATER_TAG, TALK_OF } from '../view/runWords.ts'
import { DEATH_SAYS } from '../view/controlWords.ts'
import { DAY_TICKS } from './clock.ts'
import { playRunning } from './play.ts'
import { startRun, tickRun } from './step.ts'
import type { Talk } from './state.ts'
import { stirsOf } from './unrest.ts'
import { talkAfter, talkShare, thrillFor, weightOf } from './weight.ts'

const result = (faults: readonly Fault[], more: Partial<EscapeResult> = {}): EscapeResult => ({
  pen: 1, billM: 0.2, rounds: 'stun', team: 1, killed: faults.length, kind: 'hunter', rain: false, seconds: 40, menHurt: 0,
  animals: [{ pen: 1, name: 'Hazel', fate: 'home', hurt: false, ...(faults.length ? { killed: faults.length } : {}) }], ...(faults.length ? { deaths: faults.map((fault) => ({ pen: 1, fault })) } : {}), ...more,
})

describe('the weight of the dead on the visitors', () => {
  it('is little where nobody could have been there, moderate where he was too late, and hard where he had it and did not drop it', () => {
    expect(weightOf(['little'])).toEqual({ share: 0.03, months: 2 })
    expect(weightOf(['moderate'])).toEqual({ share: 0.1, months: 4 })
    expect(weightOf(['hard'])).toEqual({ share: 0.3, months: 8 })
    // The hardest first, whatever came first; each further one by its own fault.
    expect(weightOf(['little', 'hard', 'moderate']).share).toBeCloseTo(0.3 + 0.05 + 0.02, 9)
  })
  it('runs down to nothing, and a new one is added to what is left, up to six in ten', () => {
    const first = talkAfter(null, 0, result(['hard']))!, half = 4 * MONTH_TICKS
    expect(talkShare(first, 0)).toBeCloseTo(0.7, 9)
    expect(talkShare(first, half)).toBeCloseTo(0.85, 9)
    expect(talkShare(first, 8 * MONTH_TICKS)).toBe(1)
    const second = talkAfter(first, half, result(['little']))!
    expect(-second.share).toBeCloseTo(0.15 + 0.03, 9)
    // The longer of the two.
    expect(second.ticks).toBe(4 * MONTH_TICKS)
    let t: Talk | null = null
    for (let i = 0; i < 5; i++) t = talkAfter(t, i, result(['hard', 'hard']))
    expect(-t!.share).toBe(WEIGHT.most)
  })
  it('is not lifted by a break that goes well; without one, a good end brings more, and most where it walked home with no dart in it', () => {
    const heavy = talkAfter(null, 0, result(['hard']))
    expect(talkAfter(heavy, 10, result([]))).toBe(heavy)
    expect(talkAfter(null, 0, result([]))).toMatchObject({ share: TOLD.clean.share })
    expect(talkAfter(null, 0, result([], { animals: [{ pen: 1, name: 'Moss', fate: 'home', led: true, hurt: false }] }))).toMatchObject({ share: TOLD.led.share, led: true })
    // An animal shot dead is nothing to tell of.
    expect(talkAfter(null, 0, result([], { rounds: 'lethal', animals: [{ pen: 1, name: 'Moss', fate: 'dead', hurt: false }] }))).toBeNull()
  })
  it('has a name, a size, and a line for each death that says what was, and praises nobody', () => {
    expect(TALK_OF({ name: 'Hazel', hurt: 2 }, 0.235)).toBe('Hazel killed 2 guests: 24% stay at home')
    const d = (more: Partial<Death>): Death => ({ pen: 1, fault: 'moderate', ...more })
    expect(DEATH_SAYS(d({ fault: 'hard', seconds: 9, darts: true }), 'Hazel', 'Guards 2')).toBe('Hazel killed a guest. Guards 2 had 9 seconds to kill it, but were set to Stun.')
    expect(DEATH_SAYS(d({ metres: 90 }), 'Hazel', '')).toBe('Hazel killed a guest. Nearest guards: 4 squares away.')
    expect(DEATH_SAYS(d({ metres: 10 }), 'Hazel', '')).toBe('Hazel killed a guest. Nearest guards: 1 square away.')
    expect(DEATH_SAYS(d({}), 'Hazel', '')).toBe('Hazel killed a guest. No guards were ready.')
    expect(DEATH_SAYS(d({ fault: 'little', metres: 90 }), 'Hazel', '')).toBe('Hazel killed a guest before guards could arrive.')
  })
})

describe('a Maneater', () => {
  const zoo = (): FbPark => playRunning(3, 'optimiser', { days: 8, answers: 'closed' }).run.park
  const hunterOf = (park: FbPark): number => park.pens.find((p) => p.species === 'velociraptor' || p.species === 'dilophosaurus')!.id
  /** A break of this animal with nobody at the desk. */
  const left = (park: FbPark, pen: number, seed: number): EscapeResult => { const c: Case = { kind: 'hunter', pens: [pen], rain: false, seed }; return resultOf(playEscape(park, c, commander('idle'))) }

  it('carries the people it has killed from the first on, and is twice as restless', () => {
    const park = zoo(), pen = hunterOf(park), r = left(park, pen, 1)
    expect(r.killed).toBeGreaterThan(0)
    expect(r.deaths).toHaveLength(r.killed)
    const after = { ...afterEscape(park, r), broken: [] }
    expect(penById(after, pen)!.killed).toEqual({ people: r.killed, breaks: 1 })
    const rise = (p: FbPark): number => stirsOf(p).find((s) => s.pen === pen)!.rise
    expect(rise(after)).toBeGreaterThan(rise(park))
    expect([MANEATER_TAG(1), MANEATER_TAG(2)]).toEqual(['Maneater', 'Maneater x 2'])
  }, 60_000)

  it('is put down once it has killed in two separate escapes, and not for two dead in one; the adviser says that and nothing else, and its pen stands empty', () => {
    const park = zoo(), pen = hunterOf(park), first = left(park, pen, 1), { name } = penById(park, pen)!
    expect(first.animals[0]).toMatchObject({ killed: first.killed })
    expect(first.animals[0]!.putDown).toBeUndefined()
    const once = { ...afterEscape(park, first), broken: [] }, second = left(once, pen, 2)
    expect(second.killed).toBeGreaterThan(0)
    expect(second.animals[0]).toMatchObject({ fate: 'dead', putDown: true })
    expect(BACK_HOME(second)).toBe(`We had to put ${name} down.`)
    const twice = afterEscape(once, second)
    expect(penById(twice, pen)).toBeUndefined()
    expect(emptyOf(twice, pen)?.name).toBe(name)
  }, 60_000)

  it('brings people who come for nothing else, whom the weight does not keep away, and who pay three times', () => {
    expect([0, 1, 2].map(thrillFor)).toEqual([0, MANEATER.thrill.more, MANEATER.thrill.more * (1 + MANEATER.thrill.next)])
    const park = zoo(), pen = hunterOf(park), eater = { ...park, pens: park.pens.map((p) => (p.id === pen ? { ...p, killed: { people: 2, breaks: 1 } } : p)) }
    const day = (p: FbPark, share: number): { thrills: number; others: number; each: number; other: number } => {
      const run = startRun({ seed: 3, endsAt: null, park: p })
      run.talk = { share, from: run.tick, ticks: 100 * MONTH_TICKS, pen, name: 'Hazel', hurt: 2 }
      const n = { thrills: 0, others: 0, each: 0, other: 0 }, seen = new Set<number>()
      for (let i = 0; i < 3 * DAY_TICKS; i++) {
        tickRun(run)
        for (const party of run.parties) if (!seen.has(party.id)) { seen.add(party.id); if (party.thrill) { n.thrills += party.size; n.each = party.spentM / party.size; expect(party.came).toBe(pen) } else { n.others += party.size; n.other = party.spentM / party.size } }
      }
      return n
    }
    const none = day(park, 0), light = day(eater, 0), heavy = day(eater, -0.6)
    expect(none.thrills).toBe(0)
    expect(light.thrills).toBeGreaterThan(0)
    // But for the last party, of one to five.
    expect(Math.abs(heavy.thrills - light.thrills)).toBeLessThan(6)
    expect(heavy.others).toBeLessThan(0.6 * light.others)
    expect(light.each).toBeCloseTo(3 * light.other, 9)
  }, 120_000)
})
