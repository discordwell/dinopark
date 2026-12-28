/** The owner, 2026-12-27: "Fix clipping." How much room his gun has before him (gunRoom.ts): at a wall, at a jeep that stands on the road, at a wall below ground; and in the open as much as it wants. */
import { expect, it } from 'vitest'
import type { BreachState } from '../../contract/breach.ts'
import type { PenId } from '../../contract/ids.ts'
import { hutStep, inHut, turnOfHut } from '../../level/hutTurn.ts'
import { PLAYER } from '../data/breach.ts'
import { JEEP } from '../data/journey.ts'
import { NIGHT_BODIES } from '../data/level.ts'
import { add, scale, type Vec2 } from '../geom/vec2.ts'
import { groundAt } from '../ground/world.ts'
import { oneNight } from '../testing/oneNight.ts'
import { breachView } from '../view/firstPersonView.ts'
import { GUN_ROOM, roomAhead } from './gunRoom.ts'

const { level, breach, ...night } = oneNight('compact'), yawTo = (way: Vec2): number => Math.atan2(-way.x, -way.z)
const stood = (at: Vec2, way: Vec2, more: Partial<BreachState> = {}): BreachState => ({ ...breach, opening: null, armed: true, ...more, player: { ...breach.player, at, feet: groundAt(level, at), yaw: yawTo(way), inside: null, underground: null, ...(more.player ?? {}) } })

it('behind a hut it is as near as its back wall, and turned from that as much as it wants', () => {
  let far = 0
  for (const { cell } of level.stations) {
    const out = hutStep(turnOfHut(level, cell), 0, 1), back = NIGHT_BODIES.station[0]![2]
    for (const off of [0.35, 0.7, 1.1]) expect(roomAhead(level, stood(inHut(level, cell, 0.8, back - off), out)), `hut ${cell}, ${off} m from its wall`).toBeCloseTo(off, 1)
    if (roomAhead(level, stood(inHut(level, cell, 0.8, back - 0.5), scale(out, -1))) === GUN_ROOM) far++
  }
  expect(far).toBeGreaterThan(level.stations.length / 2)
})
it('at the side of a jeep it is as near as that', () => {
  const at = add(breach.player.at, { x: 0, z: 0 }), jeep = { at: { x: at.x + JEEP.half.wide + 0.5, z: at.z }, yaw: 0 }
  expect(roomAhead(level, stood(at, { x: 1, z: 0 }, { jeeps: [jeep] as unknown as NonNullable<BreachState['jeeps']> }))).toBeCloseTo(0.5, 1)
})
it('below ground it is never more than to the wall he stands at, and his hands are told of it', () => {
  const zone = level.rooms![0]!, hatch = zone.hatches[0]!, below = { ...breach.player, at: hatch.mouth, underground: hatch.pen as PenId }
  const rooms = Array.from({ length: 24 }, (_, i) => roomAhead(level, stood(hatch.mouth, { x: Math.sin((i * Math.PI) / 12), z: Math.cos((i * Math.PI) / 12) }, { player: { ...below, yaw: (i * Math.PI) / 12 } })))
  expect(Math.min(...rooms)).toBeLessThan(1.2)
  expect(Math.min(...rooms)).toBeGreaterThanOrEqual(PLAYER.radius)
  const { cell } = level.stations[0]!, act = { ...night, level, breach: stood(inHut(level, cell, 0.8, NIGHT_BODIES.station[0]![2] - 0.4), hutStep(turnOfHut(level, cell), 0, 1)) }
  expect(breachView(act, []).hands!.ahead).toBeCloseTo(0.4, 1)
})
