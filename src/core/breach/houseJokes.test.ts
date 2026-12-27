/** R415 (playtest far-10, 2026-12-27, 1883): "The LIFT BELL again in this resort, and the belt: SAME JOKE, SECOND HOTEL. It takes something from the first." */
import { expect, it } from 'vitest'
import type { BreachState } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { HOUSE_MOVES } from '../data/houses/moves.ts'
import { TICK_HZ } from '../data/scale.ts'
import type { Vec2 } from '../geom/vec2.ts'
import { houseMoments, houseMovers } from '../view/builtView.ts'
import { jokesOver, jokesTold, moversOf, stepJokes } from './houseMovers.ts'

/** The hotel, and a resort he has built three hundred metres off: one plan. */
const level = { cellWorldMetres: 16, houses: { houses: [{ key: 'hotel', plan: 'hotel', at: { x: 0, z: 0 }, turn: 0 }, { key: 'resort', plan: 'hotel', at: { x: 300, z: 0 }, turn: 0 }], doors: [] } } as unknown as BreachLevel
const lifts = moversOf(level).filter((m) => m.what === 'lift')
const him = (at: Vec2, jokes?: NonNullable<BreachState['rooms']>['jokes']): BreachState => ({ tick: 0, player: { at, underground: null, inside: null, yaw: 0 }, rooms: { zones: [], ...(jokes === undefined ? {} : { jokes }) } }) as unknown as BreachState
/** What is heard of the houses in a minute by one who stands there, and whether the lift's doors and the belt's cases move. */
function minute(b: BreachState): { readonly heard: ReadonlySet<string>; readonly moves: boolean } {
  const heard = new Set<string>(), places = new Set<string>()
  for (let t = 0; t < 60 * TICK_HZ; t += 3) {
    const now = { ...b, tick: t } as BreachState
    for (const m of houseMoments(level, now)) heard.add(m.cue.sound)
    places.add(JSON.stringify(houseMovers(level, now).filter((e) => !e.key.includes('lamp')).map((e) => [e.key, e.at.x.toFixed(2), e.at.z.toFixed(2)])))
  }
  return { heard, moves: places.size > 1 }
}

it('the lift and the belt are told by the first hotel he comes to; the second is another house, still', () => {
  expect(lifts, 'one in each').toHaveLength(2)
  const first = stepJokes(level, him(lifts[0]!.at))
  expect(first.rooms!.jokes).toEqual({ lift: lifts[0]!.key, belt: expect.any(String) })
  const here = minute(first), there = minute({ ...first, player: { ...first.player, at: lifts[1]!.at } })
  expect([...here.heard].sort()).toEqual(['house.belt', 'house.lift.opens', 'house.lift.shuts'])
  expect(here.moves).toBe(true)
  expect([...there.heard]).toEqual([])
  expect(there.moves).toBe(false)
  // Standing there tells nothing more, and the first goes on when he comes back to it.
  expect(stepJokes(level, { ...first, player: { ...first.player, at: lifts[1]!.at } }).rooms!.jokes).toEqual(first.rooms!.jokes)
})
it('and by no house of an area after it, once told; from afar nothing is told', () => {
  const far = him({ x: lifts[0]!.at.x, z: lifts[0]!.at.z + 60 + 2 * HOUSE_MOVES.tells.near })
  expect(stepJokes(level, far)).toBe(far)
  const told = jokesTold(him(lifts[0]!.at, { lift: 'hotel:0' }), ['belt'])
  expect([...told].sort()).toEqual(['belt', 'lift'])
  expect([...minute(him(lifts[0]!.at, jokesOver(told))).heard]).toEqual([])
  expect([...minute(him(lifts[0]!.at, jokesOver(['belt']))).heard].sort()).toEqual(['house.lift.opens', 'house.lift.shuts'])
})
