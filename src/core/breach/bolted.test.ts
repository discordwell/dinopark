/**
 * R371, 144: as the wires come out, the door he came by is bolted for the night, and he leaves by another. Done wrong it is a dead end: from every hall, by every door, whatever its area's place in his
 * night, he still gets out and on. (Asked of 24 islands, 528 halls and 2304 doors as it was built; here of two.)
 */
import { describe, expect, it } from 'vitest'
import { playIsle } from '../areas/play.ts'
import { landingZoo } from '../areas/zoo.ts'
import type { HeartId } from '../data/areas.ts'
import { ROOM } from '../data/room.ts'
import { add, distance, forward, scale, sub, type Vec2 } from '../geom/vec2.ts'
import { groundAt } from '../ground/world.ts'
import { isReached, openNear, PERSON, reached } from '../ground/ways.ts'
import { startJourney } from '../journey/areas.ts'
import { layLeg } from '../journey/legs.ts'
import { withKind } from '../testing/isleWith.ts'
import { boltsBehind } from './roomDoors.ts'
import { tunnelLegs, walkBelow } from './roomPlace.ts'

describe('the door he came by, once its sensor is out', () => {
  it.each([[8, 'landing', 0], [8, 'safari', 1], [8, 'stables', 2], [8, 'high', 3], [10, 'hatchery', 3], [10, 'stables', 1]] as const)('is no dead end: island %i, %s, his area %i', (seed, kind, nth) => {
    const played = playIsle(seed, landingZoo(seed), 'sensible', 22, { breeds: 'none' }).isle
    const { isle, id: area } = kind === 'landing' ? { isle: played, id: kind } : withKind(played, kind)
    // The others of his night before it and after.
    const j = startJourney(isle), others = j.areas.filter((a) => a !== 'landing' && a !== area), seen: readonly HeartId[] = area === 'landing' ? [area] : ['landing', ...others.slice(0, nth - 1), area]
    const { level } = layLeg(isle, { ...j, areas: [...seen, ...others.filter((a) => !seen.includes(a))].slice(0, 4), seen, done: seen.slice(0, -1), leg: { kind: 'area', area } })
    const room = level.rooms![0]!, high = (p: Vec2) => ({ ...p, y: groundAt(level, p) }), gate = level.way!.town
    const onward = reached(level, PERSON, [gate.at, sub(gate.gate.at, scale(forward(gate.gate.yaw), -3))].map((p) => openNear(level, 'person', high(p), 4)).find((p) => p !== null)!)
    // Up its ladder, out by its keepers' gate or over its broken fence, and to the way on.
    const leads = room.hatches.filter((h) => {
      const up = openNear(level, 'person', high(add(h.at, scale(forward(h.facing), ROOM.hatchBodyMetres + ROOM.upStepMetres / 2))), 2.5)
      if (up === null) return false
      return isReached(level, onward, up, 1.2) || (isReached(level, reached(level, PERSON, up), high(h.gate.inside), 1.2) && isReached(level, onward, high(h.gate.outside), 1.2))
    })
    expect(leads).toHaveLength(room.hatches.length)
    for (const came of room.hatches) {
      const bolted = boltsBehind(level, room, came.pen), left = leads.filter((h) => h.pen !== bolted)
      expect(left.length, `come by ${came.pen}`).toBeGreaterThanOrEqual(bolted === undefined ? 1 : 2)
      // R402: what hangs in an area's own way has no bolt.
      if (came.own !== undefined) expect(bolted).toBeUndefined()
      else if (room.hatches.length > 3) expect(bolted).toBe(came.pen)
      if (room.hatches.length <= 2) expect(bolted).toBeUndefined()
      // It holds, and the others do not.
      for (const h of room.hatches) {
        const [mouth, on] = tunnelLegs(h)[0]!, into = scale(sub(on, mouth), 1 / distance(on, mouth))
        let p = sub(mouth, scale(into, 0.5))
        for (let k = 0; k < 60; k++) p = walkBelow(room, p, scale(into, 0.1), bolted)
        const through = (p.x - mouth.x) * into.x + (p.z - mouth.z) * into.z > 1
        expect(through, `the door of ${h.pen}`).toBe(h.pen !== bolted)
      }
    }
  }, 240_000)
})
