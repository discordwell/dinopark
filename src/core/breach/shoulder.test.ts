/** R371, 148 (playtest far-5, 2708 to 2716): a triceratops walked on through him, and he stood inside its neck. */
import { describe, expect, it } from 'vitest'
import { IDLE_INPUT, type Actor } from '../../contract/breach.ts'
import type { GameEvent } from '../../contract/game.ts'
import type { PenId, Tick } from '../../contract/ids.ts'
import { TICK_SECONDS } from '../data/scale.ts'
import { distance, forward, scale, add, type Vec2 } from '../geom/vec2.ts'
import { groundAt } from '../ground/world.ts'
import { openNear } from '../ground/ways.ts'
import { oneNight } from '../testing/oneNight.ts'
import { movePlayer, stopAtBodies } from './player.ts'
import { shouldered, trunkOf } from './shoulder.ts'

const { level, breach } = oneNight('compact')

/** How far he stands from an animal's middle line. */
function clearOf(a: Pick<Actor, 'at' | 'facing' | 'kind'>, p: Vec2): number {
  const { half, wide } = trunkOf(a.kind)!, f = forward(a.facing), on = Math.max(-half, Math.min(half, (p.x - a.at.x) * f.x + (p.z - a.at.z) * f.z))
  return distance(p, add(a.at, scale(f, on))) - wide
}

describe('a large animal that walks on', () => {
  it.each([['triceratops', 1.5], ['triceratops', 8], ['stegosaurus', 1.5], ['diplodocus', 2.5]] as const)('a %s at %s metres a second goes by him and never through him, standing, lying or walking at it', (kind, pace) => {
    const open = openNear(level, 'person', { ...level.way!.airfield.at, y: groundAt(level, level.way!.airfield.at) }, 30)!, spot = { x: open.x, z: open.z }
    for (const input of [IDLE_INPUT, { ...IDLE_INPUT, crouch: true }, { ...IDLE_INPUT, moveZ: 1 }]) {
      const facing = 0.4, f = forward(facing)
      let a = { id: 0, kind, at: add(spot, scale(f, -(trunkOf(kind)!.half + trunkOf(kind)!.wide + 3))), facing, mode: 'wander', timer: 0, rounds: 0, pack: null, pen: 1 as PenId, cause: { kind: 'scatter' } } as unknown as Actor
      let player = { ...breach.player, at: spot, feet: open.y, underground: null, inside: null, yaw: facing + Math.PI }
      const events: GameEvent[] = []
      let least = Infinity
      for (let t = 0; t < 8 / TICK_SECONDS; t++) {
        const was = a, moved = movePlayer(level, player, input, TICK_SECONDS).player
        player = { ...moved, at: stopAtBodies(level, player.at, moved.at, [a], moved.feet) } as typeof player
        a = { ...a, at: add(a.at, scale(f, pace * TICK_SECONDS)) }
        const put = shouldered(level, { actors: [was], headline: breach.headline }, { player, actors: [a], headline: breach.headline }, t as Tick, events)
        ;[player, a] = [put.player as typeof player, put.actors[0]!]
        least = Math.min(least, clearOf(a, player.at))
      }
      // No more of him against its hide than a shoulder's breadth, at any moment.
      expect(least).toBeGreaterThan(-0.05)
      expect(events.filter((e) => e.kind === 'shouldered').length).toBeGreaterThan(0)
    }
  })
})
