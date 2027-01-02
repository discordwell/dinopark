/** R449: a night through every zone he made is left in any of them and gone on with another day; and one begun when a second hall of a kind was whole goes on in that. */
import { expect, it } from 'vitest'
import type { BreachAct } from '../../contract/game.ts'
import type { Journey } from '../../contract/journey.ts'
import { startIsle } from '../areas/run.ts'
import { TICK_HZ } from '../data/scale.ts'
import { startJourney } from '../journey/areas.ts'
import { layLeg, legAfter } from '../journey/legs.ts'
import { manyIds, manyOfAKind } from '../testing/manyOfAKind.ts'
import { stepNight } from '../testing/oneNight.ts'
import { encodeIsle, openIsle } from './isleKeep.ts'
import { encodeNight, journeyIn, openNight } from './nightKeep.ts'

const isle = manyOfAKind(5, 14), [stables, second, , oak] = manyIds(isle), begun = startJourney(isle)
const seconds = (from: BreachAct, n: number): BreachAct => { let a = from; for (let i = 0; i < n * TICK_HZ; i++) a = stepNight(a).act; return a }
/** Another day: the island read from what was kept of it, and the night on that. */
const opened = (text: string): BreachAct => { const { isle: his } = openIsle(encodeIsle({ run: startIsle(isle) }, 0))!.run; return openNight(text, layLeg(his, journeyIn(text, his)!))! }

it('is found in the small room of his second stables as he left it there, with all he has seen to', () => {
  const seen = ['landing' as const, oak!, stables!], leg = layLeg(isle, legAfter(isle, { ...begun, seen, done: seen }, second!)), room = leg.level.rooms![0]!
  expect(room.plan).toBeDefined()
  // Past the guard post whoever lives is with him.
  const { culled, injured } = leg.level.detail, withYou = leg.park.detail.map((m) => m.id).filter((m) => !culled.includes(m) && !injured.includes(m))
  const below = { ...leg, breach: { ...leg.breach, opening: null, phase: 'crossing' as const, armed: true, withYou, player: { ...leg.breach.player, at: room.lever.at, underground: room.ways[0]!.id, inside: null } } }
  const left = seconds(below, 3), text = encodeNight(left, 0), back = opened(text)
  expect(text.length).toBeLessThan(200_000)
  expect(back.level.rooms).toEqual(left.level.rooms)
  expect(back.journey).toEqual(left.journey)
  expect(back.breach).toStrictEqual(left.breach)
  expect(seconds(back, 5).breach).toStrictEqual(seconds(left, 5).breach)
}, 120_000)

it('and one from before the small rooms is in the whole hall it was laid with', () => {
  const { small: _small, ...old } = begun, j: Journey = { ...old, areas: ['landing', stables!, second!, oak!], seen: ['landing', stables!], done: ['landing', stables!] }
  const leg = layLeg(isle, legAfter(isle, j, second!)), back = opened(encodeNight(leg, 0))
  expect([leg.level.rooms![0]!.plan, back.level.rooms![0]!.plan]).toEqual([undefined, undefined])
  expect(back.level.rooms).toEqual(leg.level.rooms)
}, 120_000)
