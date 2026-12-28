/** R438: the morning after he rode his own coaster in the dark one of the four who lives has one sentence for it, once; and an island on which it has been said is kept and opened. */
import { expect, it } from 'vitest'
import type { BreachState } from '../../contract/breach.ts'
import type { EndingCard } from '../../contract/game.ts'
import type { Journey } from '../../contract/journey.ts'
import { saidWhy, trainLastNight, whoWasThere, withDeeds, type DeedKind } from '../areas/deeds.ts'
import { DEEDS } from '../data/areas.ts'
import { playIsle } from '../areas/play.ts'
import { startIsle } from '../areas/run.ts'
import { areaOf, withArea, type Isle } from '../areas/state.ts'
import { landingZoo } from '../areas/zoo.ts'
import { encodeIsle, openIsle } from '../keep/isleKeep.ts'
import { playRunning } from '../running/play.ts'
import { HEARD_IT_GO } from '../view/deedWords.ts'
import { begunAgain, doneBy, leftDone, nightDeeds } from './deeds.ts'

const his = playRunning(14, 'follower', { days: 16, leaves: true, lines: 'good', coasters: 'good' }).run.park.coasters![0]!
const played = playIsle(5, landingZoo(5), 'sensible', 2).isle, landing = areaOf(played, 'landing')!
const isle: Isle = withArea({ ...played, deeds: [], seenWhy: [] }, { ...landing, site: { ...landing.site, coasters: [his] } })
const start = { areas: ['landing'], owns: [], seen: [], done: [], leg: { kind: 'area', area: 'landing' }, before: 0, past: [] } as unknown as Journey
const level = { animals: [], packs: [], own: { coasters: [{ of: { id: his.id } }] } } as unknown as Parameters<typeof doneBy>[2]
const tick = (j: Journey, coaster: object): Journey => doneBy(j, j, level, { armed: false, player: { at: { x: 0, z: 0 }, underground: {} }, actors: [], coasters: [coaster] } as unknown as BreachState, [])
const card = (...fates: readonly (readonly [string, string])[]): EndingCard => ({ there: [], fates: fates.map(([name, fate], member) => ({ member, name, fate })) }) as unknown as EndingCard

it('is written down when he is home on it, not while he rides, not for a train that goes round empty, and not when he falls after it', () => {
  expect(tick(start, { phase: 'runs', rode: 1 })).toBe(start)
  expect(tick(start, { phase: 'fills' })).toBe(start)
  const home = tick(start, { phase: 'fills', rode: 1 })
  expect(leftDone(home, null)).toEqual({ train: his.id })
  expect(tick(home, { phase: 'fills', rode: 1 })).toBe(home)
  expect(leftDone(begunAgain(home), null)).toEqual({})
  // The one that somebody rode away on (R434, 650) is out in the night all the same.
  const away = { area: 'stables', pen: 4 } as unknown as NonNullable<Journey['rode']>
  expect(begunAgain({ ...home, rode: away })).toMatchObject({ rode: away })
})

it('what has been told is told no more once the game was kept and opened, whichever deed it is: the kept list left out the saddled one (259), and it was told again', () => {
  for (const kind of Object.keys(DEEDS.days) as DeedKind[]) expect(openIsle(encodeIsle({ run: startIsle({ ...isle, seenWhy: [kind] }) }, 0))?.run.isle.seenWhy, kind).toEqual([kind])
})

it('is said once in the morning by one who lives, and by nobody where none does or the coaster is gone; the island is kept with it before and after', () => {
  const night = { ...start, past: [{ area: 'landing', broken: [], dead: [], fallen: [], train: his.id }] } as unknown as Journey
  const now = withDeeds(isle, nightDeeds(isle, night, card(['Ines', 'dead'], ['Tomas', 'survived']), isle.day))
  expect(HEARD_IT_GO).toBe('I heard the coaster go, and there was nobody left to ride it.')
  expect(trainLastNight(now)).toMatchObject({ area: 'landing', coaster: his.id, by: 'Tomas' })
  expect(whoWasThere(now, areaOf(now, 'landing')!)).toBeNull()
  const said = saidWhy(now, 'train')!
  expect(trainLastNight(said)).toBeNull()
  for (const i of [now, said]) expect(openIsle(encodeIsle({ run: startIsle(i) }, 0))!.run.isle).toMatchObject({ deeds: i.deeds, seenWhy: i.seenWhy })
  expect(trainLastNight({ ...now, day: now.day + 2 })).toBeNull()
  expect(nightDeeds(isle, night, card(['Ines', 'dead']), isle.day)).toEqual([])
  expect(nightDeeds({ ...isle, areas: isle.areas.map((a) => ({ ...a, site: { ...a.site, coasters: [] } })) }, night, card(['Tomas', 'survived']), isle.day)).toEqual([])
})
