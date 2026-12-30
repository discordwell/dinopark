/** Somebody eight metres up is out of what is done on the ground under him: one test for each rule that asked only where he is on the plan (aloft.ts). */
import { expect, test } from 'vitest'
import type { Actor, BreachState, PlayerState } from '../../contract/breach.ts'
import { IDLE_INPUT } from '../../contract/breach.ts'
import { TICK_SECONDS } from '../data/scale.ts'
import { MAP_LIE } from '../data/mapNight.ts'
import { add, scale, type Vec2 } from '../geom/vec2.ts'
import { groundAt } from '../ground/world.ts'
import { cellCentreWorld } from '../ids.ts'
import { oneNight } from '../testing/oneNight.ts'
import { stepAnimals } from './animals/step.ts'
import { inPen } from './animals/holders.ts'
import { thinkProwl } from './animals/prowl.ts'
import { outAtTheGate } from './mapNight.ts'
import { fromGateFrame } from './gateLeave.ts'
import { movePlayer } from './player.ts'
import { gateAt, inHeldPen, onFoot, wayAt } from './roomPlace.ts'
import { usableOf } from './usable.ts'
import { rackPoint } from './power.ts'

const night = oneNight('exposed')
const { level } = night
const b: BreachState = { ...night.breach, opening: null }
const you = (at: Vec2, up = 0): PlayerState => ({ ...b.player, at, feet: groundAt(level, at) + up, inside: null, underground: null })
const pens = level.rooms!.flatMap((r) => r.pens), ways = level.rooms!.flatMap((r) => r.ways)
const UP = 8

test('no station he passes over takes him in', () => {
  const at = cellCentreWorld(level.stations[0]!.cell, level.cellWorldMetres)
  const after = (up: number) => movePlayer(level, you(at, up), IDLE_INPUT, TICK_SECONDS).player.inside
  expect(after(0)).toBe(level.stations[0]!.cell)
  expect(after(UP)).toBeNull()
})

test('no door down and no keepers’ gate is worked from the air', () => {
  const h = pens.find((x) => x.fence === 'whole' && x.hold !== 'out')!
  expect(wayAt(level, you(ways[0]!.door.before))).not.toBeNull()
  expect(wayAt(level, you(ways[0]!.door.before, UP))).toBeNull()
  expect(gateAt(level, you(onFoot(h).outside))).not.toBeNull()
  expect(gateAt(level, you(onFoot(h).outside, UP))).toBeNull()
})

test('nor a station’s locker', () => {
  const s = level.stations.find((x) => !x.dark && x.rounds > 0)!, p = rackPoint(level, s.cell), at = add(p, { x: 0, z: 1 })
  const night = { ...b, hands: b.hands ?? ({ taken: [] } as unknown as NonNullable<BreachState['hands']>) }
  expect(usableOf(level, { ...night, player: { ...you(at), yaw: 0 } })?.kind).toBe('rack')
  expect(usableOf(level, { ...night, player: { ...you(at, UP), yaw: 0 } })).toBeNull()
})

test('over a pen he is not in it, for its sleepers or for the pair that keeps it', () => {
  const kept = pens.find((x) => x.holder !== undefined)!
  expect(inPen(level, kept, you(kept.gate.inside))).toBe(true)
  expect(inPen(level, kept, you(kept.gate.inside, UP))).toBe(false)
  expect(inHeldPen(level, kept.holder!.pack, you(kept.gate.inside))).toBe(true)
  expect(inHeldPen(level, kept.holder!.pack, you(kept.gate.inside, UP))).toBe(false)
})

const input = (player: PlayerState, more: Partial<Parameters<typeof stepAnimals>[1]> = {}): Parameters<typeof stepAnimals>[1] => ({
  tick: b.tick, player, from: player.at, shotFrom: null, shotHit: null, noises: [], actors: b.actors, attention: b.attention, headline: b.headline, walkedCells: 0, unarmed: false, doorGrace: false, lit: false,
  ...(b.rooms === undefined ? {} : { rooms: b.rooms }), prowl: b.prowl!, sounds: [], landing: 'hurts', cover: () => [], ...more,
})

test('a large animal under him does not bite him, and one its jaws reach does', () => {
  const big = b.actors.find((a) => a.pack === null && a.pen !== null && level.rooms!.some((r) => r.pens.some((h) => h.pen === a.pen && h.keeps !== undefined)))!
  const pen = pens.find((h) => h.pen === big.pen)!, at = add(big.at, { x: 1, z: 0 })
  const charging: Actor = { ...big, mode: 'charge', toldAt: b.tick, toldSeen: true } as Actor
  const rooms = { ...b.rooms!, zones: b.rooms!.zones.map((z, i) => ({ ...z, risen: level.rooms![i]!.pens.map((h, k) => (h.pen === pen.pen ? b.tick : z.risen[k]!)) })) }
  const run = (up: number): number => {
    let actors = b.actors.map((a) => (a.id === big.id ? charging : a)), attention = b.attention.map((a, i) => (b.actors[i]!.id === big.id ? { ...a, state: 'hostile' as const, seconds: 30, by: 'ground' as const, warned: 9 } : a)), bites = 0, headline = b.headline, prowl = b.prowl
    for (let t = 0; t < 240; t++) {
      const r = stepAnimals(level, input({ ...you(at, up), yaw: 1.57 }, { tick: (b.tick as number) + t as never, actors, attention, headline, prowl: prowl!, rooms }))
      ;[actors, attention, headline, prowl] = [[...r.actors], [...r.attention] as typeof attention, r.headline, r.prowl]
      bites += r.hits.filter((h) => h.by === big.id).length
    }
    return bites
  }
  expect(run(0)).toBeGreaterThan(0)
  expect(run(UP)).toBe(0)
})

test('a pair kept in a pen comes at nobody who goes over it', () => {
  const kept = pens.find((x) => x.holder !== undefined)!, pack = kept.holder!.pack
  const pair = b.actors.filter((a) => a.pack === pack)
  const near = add(pair[0]!.at, scale({ x: 1, z: 0 }, 2))
  const sure = b.prowl!.map((m) => (m.pack === pack ? { ...m, knows: 'curious' as const, sure: 0.99, since: ((b.tick as number) - 90) as never } : m))
  const facing = b.actors.map((a) => (a.pack === pack ? { ...a, facing: Math.atan2(-(near.x - a.at.x), -(near.z - a.at.z)) } : a))
  const knows = (up: number) => thinkProwl(level, input(you(near, up), { actors: facing }), sure).minds.find((m) => m.pack === pack)!.knows
  expect(knows(0)).toBe('coming')
  expect(knows(UP)).not.toBe('coming')
})

test('the town’s gate is gone out by on foot', () => {
  const open: BreachState = { ...b, mapNight: { ...b.mapNight!, gateOpens: 0 as never }, tick: Math.ceil(MAP_LIE.gateOpenSeconds * 30 + 1) as never }
  const at = fromGateFrame(level.way!, 0, -2.5)
  expect(outAtTheGate(level, { ...open, player: you(at) })).toBe(true)
  expect(outAtTheGate(level, { ...open, player: you(at, UP) })).toBe(false)
})
