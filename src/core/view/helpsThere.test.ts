/**
 * What a trouble is told to be ended by ends it (2026-12-31, seven newcomers): the station that a first escape is met with, the ground a pen is told to move to, and the tunnel that a hungry one's line lays at one press.
 * Counted over islands and zoos on the page itself by tools/areas/threeRules.ts helps.
 */
import { expect, it } from 'vitest'
import { guardsIn } from '../control/soon.ts'
import { act } from '../frontback/actions.ts'
import { reading } from '../frontback/hand.ts'
import type { FbPark } from '../frontback/park.ts'
import { RATING } from '../data/areas.ts'
import { FB_BUILDING } from '../data/frontBack.ts'
import { LIKED } from '../areas/whyFew.ts'
import { playRunning } from '../running/play.ts'
import { firstWith } from '../testing/isleWith.ts'
import { richOf } from './bestTurn.ts'
import { heldThere } from './fbView.ts'
import { fedSays } from './fedSays.ts'
import { moveSpot } from './goodSpot.ts'
import { guardSpot } from './guardSpot.ts'
import { whyHungry } from './penReason.ts'
import { HANDBOOK_ISLAND_SAFETY } from './handbookIsland.ts'

const zoo = (n: number, days = 9): ReturnType<typeof playRunning>['run'] => playRunning(n, 'careful', { days, leaves: true, keepers: 'back' }).run
const lackOf = (park: FbPark, pen: number): ReturnType<typeof reading>['pens'][number] => reading(park).pens.find((p) => p.pen.id === pen)!

const NEXT = { seed: 1, rain: false } as const
it('has guards sooner at an animal with the station on its gold place, by as much as is said', () => {
  const { rich, pen, spot } = firstWith(3, (n) => { const rich: FbPark = { ...richOf(zoo(n).park), round: FB_BUILDING.station.round }; return rich.pens.map(({ id }) => ({ rich, pen: id, spot: guardSpot(rich, id, NEXT) })).find((x) => x.spot) as { rich: FbPark; pen: number; spot: NonNullable<ReturnType<typeof guardSpot>> } | undefined ?? null })
  const out = act(rich, { type: 'building', kind: 'station', corner: spot.corner, turn: spot.turn })
  expect(out.ok).toBe(true)
  expect(spot.now - spot.then).toBeGreaterThan(5)
  if (out.ok) expect(guardsIn(out.park, pen, NEXT).seconds).toBeLessThan(spot.now - 3)
}, 240_000)

it('spares a pen that is told to move the staff areas, and it is fed there', () => {
  const { rich, pen, spot } = firstWith(3, (n) => { const rich = richOf(zoo(n).park); return reading(rich).pens.filter((p) => p.spoiledBy.length).map((p) => ({ rich, pen: p.pen.id, spot: moveSpot(rich, p.pen.id) })).find((x) => x.spot) as { rich: FbPark; pen: number; spot: NonNullable<ReturnType<typeof moveSpot>> } | undefined ?? null })
  // As the hand sets it down, which has keepers come to it by the better way: moved as it was it went hungry there in a zoo with dearer animals (2027-01-01).
  const out = heldThere(rich, { kind: 'moving', id: pen, hand: true }, spot.corner, spot.turn).preview
  expect(out.ok).toBe(true)
  if (out.ok) expect([lackOf(out.after, pen).kept, lackOf(out.after, pen).spoiledBy.length]).toEqual([true, 0])
}, 240_000)

it('feeds a hungry one by the tunnel its line lays, at the price that stands there', () => {
  const { run, park, p } = firstWith(2, (n) => { const run = playRunning(n, 'careless', { days: 6, keepers: 'back' }).run, park = richOf(run.park), p = reading(park).pens.find((x) => !x.kept && fedSays({ park }, x, false).digs); return p ? { run, park, p } : null })
  const fed = fedSays({ park }, p, false), why = whyHungry({ fed })!, out = act(park, { type: 'tunnel', id: Number(why.press!.data.of) })
  expect(why.press!.action).toBe('digs')
  expect(out.ok && lackOf(out.park, p.pen.id).kept).toBe(true)
  if (out.ok) expect(why.text).toContain(`$${out.priceM.toFixed(1)}M`)
}, 240_000)

// The hints said "guests like 3 to 7", and the handbook's table had all of them for 4 to 6 alone.
it('has one band of safety that guests like, in the hints and in the handbook', () => {
  expect(HANDBOOK_ISLAND_SAFETY.filter((b) => b.from >= LIKED[0] && b.to <= LIKED[1])).toEqual([{ from: LIKED[0], to: LIKED[1], is: Math.min(...RATING.comfort.slice(LIKED[0], LIKED[1] + 1)), most: 1 }])
})
