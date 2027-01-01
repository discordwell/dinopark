/**
 * What a frame puts on the ground at its own height is not lifted by the ground a second time (view/landView.ts OWN_HEIGHT): the tracks of one that is out, laid two metres down in its sunk pen, were drawn four metres
 * down and seen by nobody, and the road's crate hung over his head (2026-12-26).
 */
import { expect, it } from 'vitest'
import type { BreachState } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { Tick } from '../../contract/ids.ts'
import { notAtHome } from '../breach/atHome.ts'
import { isLift } from '../breach/chair.ts'
import { depthUnder, penSquare } from '../breach/roomPlace.ts'
import { waysDown } from '../breach/waysDown.ts'
import { DOWN_LAMP } from '../data/room.ts'
import { groundAt } from '../ground/world.ts'
import { firstWith, legTo, withKind } from '../testing/isleWith.ts'
import { oneNight } from '../testing/oneNight.ts'
import { breachView } from './firstPersonView.ts'
import { playIsle } from '../areas/play.ts'
import { landingZoo } from '../areas/zoo.ts'
import { startJourney } from '../journey/areas.ts'
import { layLeg } from '../journey/legs.ts'

const laid = oneNight('compact')
const standing = (act: BreachAct, at: { readonly x: number; readonly z: number }, more: Partial<BreachState> = {}): BreachAct => ({ ...act, breach: { ...act.breach, opening: null, phase: 'crossing', armed: true, tick: 60 as Tick, player: { ...act.breach.player, at, underground: null, inside: null }, ...more } as BreachState })

it('what he can do for an animal in a hall stands on that hall\'s floor, however deep its zone lies', () => {
  let deeper = 0
  // And the high land's, into which one is let down from the cable: it lies deeper than any other, for its shaft (roomPlace.ts depthUnder).
  const high = firstWith(3, (n) => { const { isle, id } = withKind(playIsle(n, landingZoo(n), 'sensible', 12).isle, 'high'), act = legTo(isle, id); return act.level.own?.lines?.some(isLift) === true ? act : null })
  for (const laid of [oneNight('compact'), high]) laid.level.rooms!.forEach((room, zone) => {
    const pen = room.ways[0]!.id, at = room.room.at, act = standing({ ...laid, level: { ...laid.level, unasked: { what: 'hollow', zone, at, high: 1, facing: 0 } } }, at, {}), under = { ...act, breach: { ...act.breach, player: { ...act.breach.player, underground: pen } } }
    const all = breachView(under, []).entities, hall = all.find((e) => e.key.startsWith(`zone${zone}:room`) && e.asset === 'keeper.door')!, it = all.find((e) => e.key === 'unasked:hollow')!
    if (depthUnder(laid.level, room) > 0.1) deeper++
    expect(it.at.y, `zone ${zone}`).toBeCloseTo(hall.at.y, 3)
  })
  expect(deeper, 'zones that lie deeper than the rest').toBeGreaterThan(0)
}, 240_000)

it('the bars of an arch stand on the floor of the tunnel they shut, at the foot of its ramp', () => {
  const isle = playIsle(5, landingZoo(5), 'sensible', 12, { keepers: 'tunnel' }).isle, act = layLeg(isle, startJourney(isle)), { mouths } = act.level.land!.below!
  expect(mouths.length).toBeGreaterThan(0)
  for (const m of mouths) expect(breachView(standing(act, { x: m.at.x + m.out.x * 5, z: m.at.z + m.out.z * 5 }), []).entities.find((e) => e.key === `arch:${m.cell}`)?.at.y).toBeCloseTo(m.y, 3)
}, 240_000)

it('the small lamp over a door to a keepers’ hall hangs as high over the sill of that door as its light, in a sunk pen and down a ramp as on the ground', () => {
  const isle = playIsle(5, landingZoo(5), 'sensible', 12, { keepers: 'tunnel' }).isle, act = layLeg(isle, startJourney(isle)), downs = waysDown(act.level).filter((w) => w.is !== 'tunnel')
  expect(downs.some((w) => w.floor < -1)).toBe(true)
  for (const w of downs) {
    const view = breachView(standing(act, { x: w.at.x + w.out.x * 5, z: w.at.z + w.out.z * 5 }), []), near = <T extends { readonly at: { readonly x: number; readonly z: number } }>(e: T): boolean => Math.hypot(e.at.x - w.at.x, e.at.z - w.at.z) < 1
    expect(view.entities.find((e) => e.asset === 'keeper.down' && near(e))?.at.y, w.is).toBeCloseTo(w.glass.y - DOWN_LAMP.foot, 3)
    expect(view.lamps.find((l) => l.key.startsWith('lamp:door:') && near(l))?.lightY, w.is).toBeCloseTo(w.glass.y, 3)
  }
}, 240_000)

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
