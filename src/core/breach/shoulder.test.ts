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

describe('a large animal before one who has nowhere to go', () => {
  it('backs away from him once it goes, and does not stand there with him in the corner for the rest of the night', () => {
    const corner = { x: 200, z: 200 }, wall = (id: string, a: Vec2, b: Vec2) => ({ id, shape: { kind: 'wall' as const, a, b, thickness: 0.2 }, blocksMove: true, blocksSight: true })
    const { heights: _h, ...flat } = level, barn = { ...flat, geometry: { ...level.geometry, colliders: [wall('w', corner, { x: 200, z: 230 }), wall('n', corner, { x: 230, z: 200 })] } } as typeof level
    const player = { ...breach.player, at: { x: 200.5, z: 200.5 }, feet: 0, underground: null, inside: null } as typeof breach.player, { half, wide } = trunkOf('stegosaurus')!, off = (half + wide + 0.35) / Math.SQRT2
    let a = { id: 0, kind: 'stegosaurus', at: { x: 200.5 + off, z: 200.5 + off }, facing: Math.PI / 4, mode: 'home', timer: 0, rounds: 0, pack: null, pen: 1 as PenId, cause: { kind: 'scatter' } } as unknown as Actor
    // Home lies past the barn's far end: it turns to go there, and he is in the way of its turning.
    for (let t = 0; t < 6 / TICK_SECONDS; t++) {
      const was = a, by = distance(a.at, player.at) > 9 ? 0 : 1.5 * TICK_SECONDS
      a = { ...a, at: { x: a.at.x + by, z: a.at.z + by * 0.2 }, facing: -Math.PI / 2 - 0.2 }
      a = shouldered(barn, { actors: [was], headline: breach.headline }, { player, actors: [a], headline: breach.headline }, t as Tick, []).actors[0]!
    }
    expect(distance(a.at, player.at)).toBeGreaterThan(8)
  })
})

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
