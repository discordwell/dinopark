/** R433: the one who cries by night is somebody of the player's own yard, and in the morning the head nurse knows that somebody has been at the bottles, and it knows him: here, in its crate and in whatever pen it comes to. */
import { describe, expect, it } from 'vitest'
import type { BreachState } from '../../contract/breach.ts'
import type { EndingCard } from '../../contract/game.ts'
import type { Journey } from '../../contract/journey.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { areaAct } from '../areas/acts.ts'
import { morningAfterBig } from '../areas/bigOne.ts'
import { fedLastNight, saidWhy, whoWasThere } from '../areas/deeds.ts'
import { housed } from '../areas/empty.ts'
import { playIsle } from '../areas/play.ts'
import { startIsle } from '../areas/run.ts'
import { NO_BROOD, areaOf, withArea, type Isle, type Young } from '../areas/state.ts'
import { landingZoo } from '../areas/zoo.ts'
import { youngBy } from '../breach/hallAt.ts'
import { HATCHERY } from '../data/hatchery.ts'
import { encodeIsle, openIsle } from '../keep/isleKeep.ts'
import { AT_THE_BOTTLES } from '../view/deedWords.ts'
import { fedIn, nightDeeds } from './deeds.ts'
import { morningsOf } from './morning.ts'
import { yardIn } from './yard.ts'

const played = playIsle(5, landingZoo(5), 'sensible', 14).isle, hatchery = areaOf(played, 'hatchery')!
const one = (key: number, more: Partial<Young> = {}): Young => ({ key, who: 700 + key, species: 'triceratops', name: `Clover${key}`, genes: {}, parents: ['Bea', 'Moss'], days: 1, ...more })
const with_ = (...young: Young[]): Isle => withArea({ ...played, deeds: [], seenWhy: [] }, { ...hatchery, brood: { ...(hatchery.brood ?? NO_BROOD), young, clutches: [] } })
const isle = with_(one(1, { coat: 'rust' }), one(2, { days: HATCHERY.growDays }), one(3, { species: 'velociraptor' }))
const card = { ending: 'escape', there: [], hits: [], reloads: 0, fates: [] } as unknown as EndingCard

it('is the youngest of the hatchery\'s yard that is not grown and is no hunter, by its name and in its colours; else whoever there is most of', () => {
  expect(yardIn(isle, 'hatchery').yard).toMatchObject({ name: 'Clover1', coat: 'rust', species: 'triceratops', who: 701 })
  expect(yardIn(with_(one(1), one(4)), 'hatchery').yard?.name).toBe('Clover4')
  expect(yardIn(with_(one(2, { days: HATCHERY.growDays })), 'hatchery')).toEqual({})
  expect(yardIn(isle, 'landing')).toEqual({})
  const level = { animals: [{ pen: 1, species: 'gallimimus' }], yard: yardIn(isle, 'hatchery').yard } as unknown as BreachLevel, room = { hall: 'hatchery', hatches: [{ pen: 1 }] } as unknown as NonNullable<BreachLevel['rooms']>[number]
  expect([youngBy(level, room), youngBy({ ...level, yard: undefined } as unknown as BreachLevel, room)]).toEqual(['triceratops', 'gallimimus'])
  expect(fedIn({ ...level, rooms: [room] }, { young: { fed: 5 } } as unknown as BreachState)).toEqual({ fed: { young: 'triceratops', who: 701 } })
  expect(fedIn({ ...level, rooms: [room] }, { young: { lies: 5 } } as unknown as BreachState)).toEqual({})
})

describe('the morning after', () => {
  const journey = { past: [{ area: 'landing', broken: [], dead: [], fallen: [] }, { area: 'hatchery', broken: [], dead: [], fallen: [], fed: { young: 'triceratops', who: 701 } }], did: [{ area: 'hatchery', what: 'bottle' }] } as unknown as Journey
  const wakes = (): Isle => { const r = startIsle(isle); r.cut = true; const [first, ...others] = morningsOf(isle, journey, card); expect(morningAfterBig(r, first!.report, others, nightDeeds(isle, journey, card, isle.day + 1))).toBe(true); return r.isle }
  it('the head nurse has one sentence, once, that leads to whoever had it; and nobody comes to stand by anything for it', () => {
    const now = wakes()
    expect(AT_THE_BOTTLES).toBe('Somebody has been at the bottles.')
    expect(fedLastNight(now)).toEqual({ area: 'hatchery', young: 1 })
    expect(whoWasThere(now, areaOf(now, 'hatchery')!)).toBeNull()
    expect(fedLastNight(saidWhy(now, 'bottle')!)).toBeNull()
    expect(fedLastNight({ ...now, day: now.deeds!.find((d) => d.what === 'bottle')!.day + 2 })).toBeNull()
    // It was nobody's of his: she says it all the same, and it leads nowhere.
    expect(fedLastNight({ ...now, deeds: [{ what: 'bottle', area: 'hatchery', day: now.day, young: 'gallimimus' }] })).toEqual({ area: 'hatchery', young: null })
  })
  it('it knows him, and no other does, and so it is once the game was kept and opened', () => {
    const now = wakes()
    for (const i of [now, openIsle(encodeIsle({ run: startIsle(now) }, 0))!.run.isle]) expect(areaOf(i, 'hatchery')!.brood!.young.map((y) => [y.key, y.knows ?? false])).toEqual([[1, true], [2, false], [3, false]])
    expect(areaOf(now, 'hatchery')!.small).toBeUndefined()
  })
  it('it knows him still in its crate and in its pen; and whoever comes into that pen after it does not', () => {
    const now = wakes(), a = areaOf(now, 'hatchery')!, grown = withArea(now, { ...a, brood: { ...a.brood!, young: a.brood!.young.map((y) => ({ ...y, days: HATCHERY.growDays })) } })
    const out = areaAct(grown, { do: 'young', area: 'hatchery', key: 1, to: 'crate' })
    if (!out.ok) throw new Error(out.refusal.code)
    const crate = out.isle.crates.at(-1)!, pen = areaOf(now, 'landing')!.site.pens[0]!
    expect(crate.knows).toBe(true)
    expect(housed(pen, crate, 9).pen.knows).toBe(true)
    expect(housed({ ...pen, knows: true }, { species: pen.species, name: 'Somebody' }, 9).pen.knows).toBeUndefined()
  })
  it('of a night in which he fed nobody nothing is said', () => {
    const none = { ...journey, past: journey.past.map(({ fed: _f, ...p }) => p), did: [] } as unknown as Journey
    expect(nightDeeds(isle, none, card, 9).filter((d) => d.what === 'bottle')).toEqual([])
  })
})
