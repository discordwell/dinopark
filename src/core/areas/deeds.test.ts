/** Somebody sees why (R399). day-4, of five warm lamps round a young one's pen: "Because of the lamp I lit that night. Nobody asked, nobody will ever see why." It is worth nothing unless it is true. */
import { describe, expect, it } from 'vitest'
import type { BreachState } from '../../contract/breach.ts'
import type { EndingCard, GameEvent } from '../../contract/game.ts'
import type { Journey } from '../../contract/journey.ts'
import { DEEDS } from '../data/areas.ts'
import { CELL_WORLD_METRES as M } from '../data/scale.ts'
import { sideOf, xOf, yOf, type FbPiece } from '../frontback/park.ts'
import { SW, middleOf } from '../frontback/pieces.ts'
import { begunAgain, deedsOf, doneBy, leftDone, nightDeeds } from '../journey/deeds.ts'
import { stoodBefore } from '../journey/stood.ts'
import { STRIKE_WARNING } from '../data/animals.ts'
import { LED, remembers, whoRemembers } from '../view/deedWords.ts'
import { areaAct } from './acts.ts'
import { alongWay, ledLastNight, saidWhy, whoWasThere, withDeeds, type Deed } from './deeds.ts'
import { playIsle } from './play.ts'
import { areaOf, withArea, type Isle } from './state.ts'
import { landingZoo } from './zoo.ts'

const base = playIsle(3, landingZoo(3), 'sensible', 12, { breeds: 'goal' }).isle, NIGHT = base.day - 1
/** One that hatched on the island and has a pen: made so where the scripted hand has sold them all. */
const [area, pen] = base.areas.flatMap((a) => a.site.pens.filter((p) => p.who !== undefined).map((p) => [a, p] as const))[0]!
const born = (day: number): Isle => ({ ...base, parties: [], bred: { ...base.bred, kin: base.bred.kin.map((k) => (k.who === pen.who ? { ...k, of: [1, 2] as const, born: day } : k)) } })
const spotBy = (n: number): number => (yOf(pen.corner) * 4 - 1) * SW + xOf(pen.corner) * 4 + n * 2
const piece = (n: number, more: Partial<FbPiece>): FbPiece => ({ id: 9000 + n, kind: 'lamp', spot: spotBy(n), turn: 'south', look: 0, ink: 0, day: base.day, ...more } as FbPiece)
const having = (isle: Isle, put: readonly FbPiece[], deeds: readonly Deed[], later = 3): Isle => {
  const a = areaOf(isle, area.id)!, next = withArea(isle, { ...a, site: { ...a.site, decor: [...(a.site.decor ?? []).filter((d) => d.kind === 'trees'), ...put] } })
  return { ...withDeeds({ ...next, deeds: [], seenWhy: [] }, deeds), day: base.day + later }
}
const sees = (isle: Isle) => whoWasThere(isle, areaOf(isle, area.id)!)
const lit: Deed = { what: 'lamp', area: 'hatchery', day: NIGHT, young: pen.species }
const lamps = [0, 1, 2, 3, 4].map((n) => piece(n, {}))

describe('the lamps round the young one', () => {
  it('bring the head nurse, who found a lamp burning that none of them had lit', () => {
    const s = sees(having(born(NIGHT + 2), lamps, [lit]))!
    expect(whoRemembers(s)).toEqual({ as: 'nurse', name: 'The head nurse' })
    expect(remembers(s)).toContain('none of us had lit it')
  })
  it('bring nobody on the day they are set down, nor for lamps that stood there before, too few, or asked for; nor round one of another kind, or born long before', () => {
    expect(sees(having(born(NIGHT + 2), lamps, [lit], 0))).toBeNull()
    expect(sees(having(born(NIGHT + 2), lamps.map((p) => ({ ...p, day: NIGHT })), [lit]))).toBeNull()
    expect(sees(having(born(NIGHT + 2), lamps.slice(0, DEEDS.lamps - 1), [lit]))).toBeNull()
    expect(sees(having({ ...born(NIGHT + 2), parties: [{ kind: 'sets', day: 3, how: 'met', who: [pen.who!], said: 'great:television' }] }, lamps, [lit]))).toBeNull()
    expect(sees(having(born(NIGHT + 2), lamps, [{ ...lit, young: pen.species === 'gallimimus' ? 'triceratops' : 'gallimimus' }]))).toBeNull()
    expect(sees(having(born(NIGHT - 6), lamps, [lit]))).toBeNull()
    expect(sees(having(born(NIGHT + 2), lamps, []))).toBeNull()
  })
  it('is said once, and by nobody again', () => {
    const isle = having(born(NIGHT + 2), lamps, [lit]), out = areaAct(isle, { do: 'seenWhy', what: 'lamp' })
    if (!out.ok) throw new Error(out.refusal.code)
    expect(out.priceM).toBe(0)
    expect(sees(out.isle)).toBeNull()
    expect(sees(withDeeds(out.isle, [lit]))).toBeNull()
    expect(saidWhy(out.isle, 'lamp')).toBeNull()
  })
})

describe('a statue of one that stood before him', () => {
  const held: Deed = { what: 'held', area: area.id, day: NIGHT, who: pen.who!, by: 'Reyes' }, of = { pen: pen.id, species: pen.species, name: pen.name }
  it('brings a man who was with him: of that night, or with words of his on it, and of no other animal', () => {
    const s = sees(having(base, [piece(0, { kind: 'statue', of: { ...of, moment: { what: 'night', when: 'Day 12 of the island' } } })], [held]))!
    expect([whoRemembers(s).name, remembers(s)]).toEqual(['Reyes', 'We were all waiting for the shot. There was none.'])
    expect(sees(having(base, [piece(0, { kind: 'statue', of, plate: 'I DID NOT SHOOT' })], [held]))).not.toBeNull()
    expect(sees(having(base, [piece(0, { kind: 'statue', of })], [held]))).toBeNull()
    expect(sees(having(base, [piece(0, { kind: 'statue', of: { ...of, pen: -1, name: 'Nobody' }, plate: 'I DID NOT SHOOT' })], [held]))).toBeNull()
  })
})

describe('where a man fell, and how far one came that got out', () => {
  it('a bench there brings another who lives, and one further off nobody', () => {
    const at = middleOf(piece(0, { kind: 'bench' })), fell: Deed = { what: 'fell', area: area.id, day: NIGHT, name: 'Abara', x: at.x + 6, z: at.z, by: 'Dana' }
    const s = sees(having(base, [piece(0, { kind: 'bench' })], [fell]))!
    expect([whoRemembers(s).name, remembers(s)]).toEqual(['Dana', 'This is where Abara fell. None of us was as quick.'])
    expect(sees(having(base, [piece(0, { kind: 'bench' })], [{ ...fell, x: at.x + 40 }]))).toBeNull()
    expect(sees(having(base, [piece(0, { kind: 'hedge' })], [fell]))).toBeNull()
  })
  it('its statue on the spot brings the keeper it went home behind', () => {
    const cell = pen.corner, home: Deed = { what: 'home', area: area.id, day: NIGHT, pen: pen.id, at: cell }, of = { pen: pen.id, species: pen.species, name: pen.name }
    expect(whoRemembers(sees(having(base, [piece(1, { kind: 'statue', of })], [home]))!).as).toBe('keeper')
    expect(sees(having(base, [piece(1, { kind: 'statue', of })], [{ ...home, at: cell + sideOf(pen) + 6 }]))).toBeNull()
  })
})

describe('a ride along the way he went', () => {
  const row = (y: number, from: number, to: number): number[] => Array.from({ length: Math.abs(to - from) + 1 }, (_, i) => y * 30 + from + Math.sign(to - from) * i)
  it('is one that goes where he went in the order he went, one way or the other, and beside it by a square', () => {
    const ride = [...row(5, 4, 22), ...row(9, 22, 4)]
    expect(alongWay(ride, row(5, 2, 25))).toHaveLength(19)
    expect(alongWay(ride, row(6, 25, 2))).toHaveLength(19)
    expect(alongWay(ride, row(14, 2, 25))).toHaveLength(0)
  })
  it('is none that only lies over ground he crossed again and again, for all that he was near each of its squares', () => {
    const ride = row(5, 2, 25), across = Array.from({ length: 8 }, (_, i) => Array.from({ length: 12 }, (_, y) => (i % 2 ? 11 - y : y) * 30 + 3 + i * 3)).flat()
    expect(alongWay(ride, across).length).toBeLessThan(DEEDS.way.squares)
  })
})

describe('what he does in a night', () => {
  const at = (cell: number) => ({ x: (xOf(cell) + 0.5) * M, z: (yOf(cell) + 0.5) * M })
  const start: Journey = { areas: [area.id], owns: [area.id], seen: [area.id], done: [], leg: { kind: 'area', area: area.id }, before: 0, past: [] } as unknown as Journey
  const tick = (j: Journey, cell: number, more: { armed?: boolean; frames?: number; shot?: boolean; below?: boolean } = {}): Journey => {
    const b = { tick: 9, armed: more.armed !== false, player: { at: at(cell), underground: more.below ? {} : null }, actors: more.frames === undefined ? [] : [{ pen: more.frames, framed: { at: 9, seconds: STRIKE_WARNING.framedSeconds } }] } as unknown as BreachState
    return doneBy(j, stoodBefore(j, b), { animals: [], packs: [] }, b, more.shot ? [{ kind: 'shot' } as unknown as GameEvent] : [])
  }
  it('is the squares he went over above ground, each once, and whom he faced with a loaded gun and did not fire at', () => {
    let j = tick(tick(tick(tick(start, 40), 40), 41), 42, { below: true })
    expect(j.trod).toEqual([40, 41])
    expect(tick(j, 41)).toBe(j)
    j = tick(j, 41, { frames: pen.id })
    expect(leftDone(j, null)).toEqual({ trod: [40, 41], held: [pen.id] })
    expect(leftDone(tick(j, 41, { shot: true }), null).held).toBeUndefined()
    // He falls, and the area begins again: none of it has happened.
    expect(leftDone(begunAgain(tick(j, 41, { shot: true })), null)).toEqual({})
    // R436: or it begins again where he had come by then, and only what he did since has not.
    expect(leftDone(begunAgain(tick(j, 43, { shot: true }), deedsOf(j)), null)).toEqual({ trod: [40, 41], held: [pen.id] })
    expect(leftDone(tick(start, 40, { frames: pen.id, armed: false }), null).held).toBeUndefined()
  })
  it('is the pen he led hunters into, and whether its own slept: never one he came to alone, only went by, or where nobody of his that eats plants lives', () => {
    const level = { animals: [{ pen: 7, species: 'triceratops', state: 'held', cells: [40, 41] }, { pen: 8, species: 'velociraptor', state: 'held', cells: [50] }], rooms: [{ hatches: [{ pen: 7, at: at(41) }] }] } as unknown as Parameters<typeof doneBy>[2]
    const night = (j: Journey, me: number, his: number, more: { after?: boolean; own?: string; below?: number } = {}): Journey => doneBy(j, j, level, {
      armed: false, player: { at: at(me), underground: more.below ?? null }, prowl: [{ pack: 1, knows: more.after === false ? 'unaware' : 'coming' }],
      actors: [{ pen: 7, pack: null, mode: 'home', at: at(40), penned: more.own ?? 'lies' }, { pen: null, pack: 1, mode: 'prowl', at: at(his) }],
    } as unknown as BreachState, [])
    expect(night(start, 40, 60).led).toBeUndefined()
    expect(night(start, 40, 41, { after: false }).led).toBeUndefined()
    expect(night(start, 60, 41).led).toBeUndefined()
    expect(night(start, 50, 50).led).toBeUndefined()
    const led = night(start, 40, 41)
    expect(led.led).toEqual({ pen: 7, slept: true, hatch: false })
    expect(night(led, 40, 41, { below: 7 }).led).toEqual({ pen: 7, slept: true, hatch: true })
    // It lifts its head once, and has not slept through it.
    expect(night(night(led, 60, 61, { own: 'listens' }), 60, 61).led).toEqual({ pen: 7, slept: false, hatch: false })
  })
  it('is told of that pen in the morning by its keeper, where the one who lives there is at home and lives', () => {
    const past = (more: object) => [{ area: area.id, broken: [], dead: [], fallen: [], led: { pen: pen.id, slept: true, hatch: true }, ...more }], none = { fates: [] } as unknown as Pick<EndingCard, 'fates' | 'there'>
    const deeds = nightDeeds(base, { ...start, past: past({}) }, none, NIGHT)
    expect(deeds).toEqual([{ what: 'led', area: area.id, day: NIGHT, pen: pen.id, slept: true, hatch: true }])
    expect(nightDeeds(base, { ...start, past: past({ broken: [pen.id] }) }, none, NIGHT)).toEqual([])
    expect(nightDeeds(base, { ...start, past: past({ dead: [{ home: pen.id, count: 1 }] }) }, none, NIGHT)).toEqual([])
    // A night from before it was kept says nothing.
    expect(nightDeeds(base, { ...start, past: past({ led: undefined }) }, none, NIGHT)).toEqual([])
    const isle = withDeeds({ ...base, deeds: [], seenWhy: [] }, deeds), told = ledLastNight(isle)!
    expect(LED(told.name, told.deed.slept, told.deed.hatch)).toBe(`${pen.name} slept through it. There are claw marks on the hatch.`)
    expect(ledLastNight({ ...isle, day: base.day + 1 })).toBeNull()
    expect(ledLastNight(saidWhy(isle, 'led')!)).toBeNull()
    expect(whoWasThere(isle, areaOf(isle, area.id)!)).toBeNull()
  })
  it('is told by nobody who died, and by nobody where all of them did', () => {
    const past = [{ area: area.id, broken: [], dead: [], fallen: [{ name: 'Abara', at: { x: 100, z: 100 }, forHim: true as const }], trod: [40, 41], held: [pen.id], lamp: pen.species }]
    const card = (fates: readonly (readonly [string, 'survived' | 'died'])[]): Pick<EndingCard, 'fates' | 'there'> => ({ fates: fates.map(([name, fate], member) => ({ member, name, fate })) as unknown as EndingCard['fates'] })
    const some = nightDeeds(base, { ...start, past }, card([['Abara', 'died'], ['Dana', 'survived']]), NIGHT)
    expect(some.map((d) => d.what).sort()).toEqual(['fell', 'held', 'lamp', 'way'])
    for (const d of some) if ('by' in d) expect(d.by).toBe('Dana')
    expect(nightDeeds(base, { ...start, past }, card([['Abara', 'died'], ['Dana', 'died']]), NIGHT).map((d) => d.what)).toEqual(['lamp'])
  })
})
