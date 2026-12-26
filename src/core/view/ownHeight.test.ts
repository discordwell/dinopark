/**
 * What a frame puts on the ground at its own height is not lifted by the ground a second time (view/landView.ts OWN_HEIGHT): the tracks of one that is out, laid two metres down in its sunk pen, were drawn four metres
 * down and seen by nobody, and the road's crate hung over his head (2026-12-26).
 */
import { expect, it } from 'vitest'
import type { BreachState } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { Tick } from '../../contract/ids.ts'
import { notAtHome } from '../breach/atHome.ts'
import { penSquare } from '../breach/roomPlace.ts'
import { groundAt } from '../ground/world.ts'
import { oneNight } from '../testing/oneNight.ts'
import { breachView } from './firstPersonView.ts'

const laid = oneNight('compact')
const standing = (act: BreachAct, at: { readonly x: number; readonly z: number }, more: Partial<BreachState> = {}): BreachAct => ({ ...act, breach: { ...act.breach, opening: null, phase: 'crossing', armed: true, tick: 60 as Tick, player: { ...act.breach.player, at, underground: null, inside: null }, ...more } as BreachState })

it('the prints of one that is out, and what he can do for an animal, stand on the ground as it is there', () => {
  const loved = laid.level.animals.map((a) => ({ pen: a.pen, species: a.species, name: 'Sprout' })), level = { ...laid.level, loved }
  const l = loved.find((x) => notAtHome(level, laid.breach, x))!, sq = penSquare(level.animals.find((a) => a.pen === l.pen)!.cells, level.cellWorldMetres), you = { x: (sq.min.x + sq.max.x) / 2, z: sq.max.z + 2 }, low = { x: you.x, z: sq.max.z - 12 }
  expect(groundAt(level, low)).toBeLessThan(-1)
  const act = standing({ ...laid, level: { ...level, unasked: { what: 'crate', at: low, high: 1, facing: 0 } } }, you), all = breachView(act, []).entities
  const its = all.filter((e) => e.key.startsWith(`home:${l.pen}:print`) || e.key.startsWith('unasked:'))
  expect(its.length).toBeGreaterThan(5)
  expect(its.some((e) => e.key === 'unasked:crate')).toBe(true)
  for (const p of its) expect(Math.abs(p.at.y - groundAt(level, p.at)), p.key).toBeLessThan(0.12)
})
