/** The four are there in the morning (R408). far-8 had brought all four home alive and "never found them, by face, name or word. That is the worst thing about the morning". */
import { describe, expect, it } from 'vitest'
import type { EndingCard } from '../../contract/game.ts'
import { CREW } from '../data/areas.ts'
import type { FbPiece } from '../frontback/park.ts'
import { tickAt } from '../running/clock.ts'
import { crewSays, goodMorning, worksHere } from '../view/crewWords.ts'
import { TALK_OF } from '../view/runWords.ts'
import { bigComes, morningAfterBig } from './bigOne.ts'
import { cameHome, crewPosted, memorials, menAt, whereIs, withCrew, type CameHome } from './crew.ts'
import { playIsle } from './play.ts'
import { startIsle } from './run.ts'
import { withArea, type Isle } from './state.ts'
import { landingZoo } from './zoo.ts'

const base = playIsle(3, landingZoo(3), 'sensible', 8).isle
type Fate = EndingCard['fates'][number]
const card = (fates: readonly (readonly [string, Fate['fate'], boolean?])[], there?: readonly number[]) => ({ fates: fates.map(([name, fate, shown], member) => ({ member, name, fate, ...(shown === undefined ? {} : { shown }) })), ...(there ? { there } : {}) }) as unknown as Pick<EndingCard, 'fates' | 'there'>
const FAR8 = card([['Okafor', 'culled', true], ['Reyes', 'survived'], ['Dana', 'survived'], ['Marsh', 'survived'], ['Abara', 'survived'], ['Lindqvist', 'culled', false]])

describe('who came home', () => {
  it('is told off the night\'s card, and how it was with each who did not', () => {
    expect(cameHome(FAR8)).toEqual({ men: ['Reyes', 'Dana', 'Marsh', 'Abara'], lost: [{ name: 'Okafor', how: 'room' }, { name: 'Lindqvist', how: 'first' }] })
    // One who stood under the town's lamp lives, whatever the cut's books say; one who fell for him in an area does not.
    expect(cameHome(card([['Reyes', 'culled'], ['Dana', 'survived']], [0])).men).toEqual(['Reyes', 'Dana'])
    expect(cameHome(FAR8, { past: [{ area: 'landing', broken: [], dead: [], fallen: [{ name: 'Dana', at: null, forHim: true }] }] }).lost).toContainEqual({ name: 'Dana', how: 'fell' })
  })
  it('is said good morning by one of them, by name, with everybody who is there and everybody who is not; and by nobody where none lives', () => {
    const said = goodMorning(withCrew(base, cameHome(FAR8)).crew!, 1)!
    expect(said).toEqual({ by: 'Dana', text: 'Morning. Dana here, with Reyes, Marsh and Abara. Okafor was in the room with you as it began. Lindqvist went before any of us knew that it had begun. You two never met.' })
    expect(goodMorning({ men: [{ name: 'Marsh' }], lost: [{ name: 'Abara', how: 'fell' }] }, 5)!.text).toBe('Morning. Marsh here. There is only me. Abara did not come back.')
    expect(goodMorning({ men: [{ name: 'Marsh' }, { name: 'Dana' }], lost: [] }, 0)!.text).toBe('Morning. Marsh here, with Dana. That is everybody. We have counted twice.')
    expect(goodMorning({ men: [], lost: [{ name: 'Abara', how: 'fell' }] }, 0)).toBeNull()
  })
  it('is kept with the island from the morning on', () => {
    const r = startIsle({ ...base, big: { on: 1, came: null } })
    bigComes(r)
    r.cut = true
    expect(morningAfterBig(r, { ending: 'escape', broken: [], fallen: [] }, [], [], cameHome(FAR8))).toBe(true)
    expect(r.isle.crew!.men.map((m) => m.name)).toEqual(['Reyes', 'Dana', 'Marsh', 'Abara'])
  })
})

describe('the animals, after it', () => {
  it('have it on their cards what they were to him that night; and people talk of the night and not of "the hurt" (D270, D273)', () => {
    const r = startIsle({ ...base, big: { on: 1, came: null } }), [a, b, c, d] = base.areas[0]!.site.pens.map((p) => p.id) as [number, number, number, number]
    bigComes(r)
    r.cut = true
    morningAfterBig(r, { ending: 'escape', broken: [a, b], fallen: [], seen: [b, c], held: [b], struck: [a] })
    const of = (id: number) => r.isle.areas[0]!.site.pens.find((p) => p.id === id)!.thatNight, day = base.day + 1
    expect([of(a), of(b), of(c), of(d)]).toEqual([{ day, out: true, struck: true }, { day, out: true, met: true, held: true }, { day, met: true }, undefined])
    expect(TALK_OF(r.isle.talk!)).toMatch(/^They talk about the night .+ got out$/)
    expect(TALK_OF({ name: 'Sorrel', hurt: 4 })).toBe('They talk about Sorrel, who got out: 4 guests were hurt')
  })
})

describe('where they are', () => {
  const came: CameHome = { men: ['Reyes', 'Dana', 'Marsh', 'Abara'], lost: [{ name: 'Okafor', how: 'fell' }] }
  const landing = base.areas[0]!, houses = (kinds: readonly string[]): Isle => withArea({ ...base, areas: [landing] }, { ...landing, site: { ...landing.site, fallen: [], decor: [], buildings: [...landing.site.buildings.filter((b) => b.kind === 'control' || b.kind === 'visitorCenter'), ...kinds.map((kind, i) => ({ id: 700 + i, kind: kind as 'station', corner: 200 + i * 4, turn: 'south' as const, armoury: false, weapons: 0 }))] } })
  it('is at the guard stations, as many at each; without one at a keepers\' yard, and else at the command center', () => {
    const two = withCrew(houses(['station', 'yard', 'station']), came)
    expect([700, 701, 702].map((b) => menAt(two, 'landing', b))).toEqual([['Reyes', 'Marsh'], [], ['Dana', 'Abara']])
    expect(worksHere(menAt(two, 'landing', 700))).toBe('Reyes and Marsh work here.')
    expect(menAt(withCrew(houses(['yard']), came), 'landing', 700)).toHaveLength(4)
    const control = landing.site.buildings.find((b) => b.kind === 'control')!.id
    expect(menAt(withCrew(houses([]), came), 'landing', control)).toHaveLength(4)
  })
  it('stays so while the house stands; they go to a station that is built later, and leave one that is pulled down', () => {
    const yard = withCrew(houses(['yard']), came), more = crewPosted({ ...yard, areas: houses(['yard', 'station']).areas })
    expect(crewPosted(yard)).toBe(yard)
    expect(menAt(more, 'landing', 701)).toHaveLength(4)
    expect(menAt(crewPosted({ ...more, areas: houses(['yard']).areas }), 'landing', 700)).toHaveLength(4)
  })
  it('is, some of an afternoon, the stone of one who did not come back, or his wreath till it stands: another of them each day', () => {
    const isle = withCrew(houses(['station']), came), hour = tickAt(CREW.visits.from + 1), stone = { id: 5, kind: 'stone', spot: 900, turn: 'south', look: 0, ink: 0, day: 0, names: ['Okafor'] } as unknown as FbPiece
    expect(memorials(isle)).toEqual([])
    const wreath = withArea(isle, { ...isle.areas[0]!, site: { ...isle.areas[0]!.site, fallen: [{ name: 'Okafor', building: 700 }] } })
    expect(memorials(wreath).map((m) => m.kind)).toEqual(['wreath'])
    const stands = withArea(wreath, { ...wreath.areas[0]!, site: { ...wreath.areas[0]!.site, decor: [stone] } })
    expect(memorials(stands).map((m) => m.kind)).toEqual(['stone'])
    const who = (day: number, at: number): number[] => [0, 1, 2, 3].filter((i) => whereIs({ ...stands, day: isle.crew!.day + day }, i, at)!.kind === 'stone')
    expect([1, 2, 3, 4].map((d) => who(d, hour))).toEqual([[1], [2], [3], [0]])
    expect(who(1, tickAt(CREW.visits.from - 1))).toEqual([])
    expect(crewSays('Dana', 1, 0, [], ['Okafor'], true)).toContain('Okafor')
  })
})
