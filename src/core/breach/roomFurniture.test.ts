import { describe, expect, it } from 'vitest'
import type { Seed } from '../../contract/ids.ts'
import type { GameEvent } from '../../contract/game.ts'
import type { RoomLevel } from '../../contract/room.ts'
import { PLAYER } from '../data/breach.ts'
import { ROOM } from '../data/room.ts'
import { TICK_SECONDS } from '../data/scale.ts'
import { nightOf } from '../frontback/night.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import { atTheDoor } from '../testing/cut.ts'
import { referencePark } from '../testing/referenceParks.ts'
import { withWay } from './mapNight.ts'
import { withRoom } from './room.ts'
import { doorOpen, doorsMoved } from './roomDoors.ts'
import { furnitureOf } from './roomFurniture.ts'
import { clearBelow, tunnelLegs, walkBelow } from './roomPlace.ts'

/** Every keeper room of the test parks: the prototype's (`&room=1`) and each zone's (`&rooms=1`). */
const rooms: [string, RoomLevel][] = (['compact', 'exposed', 'sprawling'] as const).flatMap((name) => {
  const found = referencePark(name)
  const door = atTheDoor(nightOf(found.park, found.seed as Seed).act)
  const one = withRoom(withWay(door, 'map')).level.room!
  return [[`${name} room`, one] as [string, RoomLevel], ...withWay(door, 'map', { rooms: true }).level.rooms!.map((r, z): [string, RoomLevel] => [`${name} zone ${z}`, r])]
})

describe('a keeper room\'s furniture', () => {
  it('every room has all of it, each piece on its own stretch of wall', () => {
    for (const [name, room] of rooms) {
      const all = furnitureOf(room)
      expect(all.map((f) => f.kind).sort(), name).toEqual(['bay', 'bench', 'board', 'lockers', 'rack', 'stores', 'trolley'])
      for (const a of all) for (const b of all) if (a !== b && a.wall === b.wall) expect(a.to <= b.from || b.to <= a.from, `${name}: ${a.kind} and ${b.kind}`).toBe(true)
    }
  })

  it('a player walks from every ladder to the all-clear past it, by the straight way a person takes', () => {
    for (const [name, room] of rooms) for (const h of room.hatches) {
      const c = room.room.at
      const stops: Vec2[] = [...tunnelLegs(h).map(([a]) => a).reverse(), c, room.lever.at]
      let at: Vec2 = h.at
      for (const to of stops) {
        for (let i = 0; i < 4000 && distance(at, to) > 0.2; i++) {
          const d = distance(at, to)
          const step = Math.min(d, PLAYER.walk * TICK_SECONDS)
          at = walkBelow(room, at, { x: ((to.x - at.x) / d) * step, z: ((to.z - at.z) / d) * step })
        }
        expect(distance(at, to), `${name}, pen ${h.pen}`).toBeLessThanOrEqual(0.2)
      }
    }
  })

  // The step-mode walk, 2026-12-22 (frames 027 to 035): a hand's width off the tunnel's middle, W held, nobody could step
  // out of the door into the room.
  it('nobody is held in a doorway, wherever in the tunnel he walks', () => {
    for (const [name, room] of rooms) for (const h of room.hatches) for (const off of [-0.8, -0.5, 0.3, 0.8]) for (const way of [1, -1]) {
      const [mouth, next] = tunnelLegs(h)[0]!
      const d = distance(mouth, next)
      const inward = { x: (mouth.x - next.x) / d, z: (mouth.z - next.z) / d }
      const start = { x: mouth.x - inward.x * 2 * way - inward.z * off, z: mouth.z - inward.z * 2 * way + inward.x * off }
      if (!clearBelow(room, start)) continue
      let at: Vec2 = start
      const step = PLAYER.walk * TICK_SECONDS
      for (let i = 0; i < 60; i++) at = walkBelow(room, at, { x: inward.x * step * way, z: inward.z * step * way })
      expect(((at.x - mouth.x) * inward.x + (at.z - mouth.z) * inward.z) * way, `${name}, pen ${h.pen}, ${off} off, ${way > 0 ? 'in' : 'out'}`).toBeGreaterThan(1)
    }
  })

  it('you do not walk through it, and you do walk up to it', () => {
    for (const [name, room] of rooms) for (const f of furnitureOf(room)) {
      if (f.box === null) continue
      const middle = { x: (f.box.min.x + f.box.max.x) / 2, z: (f.box.min.z + f.box.max.z) / 2 }
      expect(clearBelow(room, middle), `${name} ${f.kind}`).toBe(false)
      const deep = distance(f.at, middle) * 2
      expect(clearBelow(room, { x: f.at.x + f.front.x * (deep + PLAYER.radius + 0.05), z: f.at.z + f.front.z * (deep + PLAYER.radius + 0.05) }), `${name} ${f.kind}`).toBe(true)
    }
  })
})

describe('the pressure doors', () => {
  it('stand open before you reach them, and are shut behind you by the time you are well in, heard once each', () => {
    const [, room] = rooms[0]!
    room.hatches.forEach((h, i) => {
      const [mouth, out] = tunnelLegs(h)[0]!
      const d = distance(mouth, out)
      const dir = { x: (mouth.x - out.x) / d, z: (mouth.z - out.z) / d }
      const events: GameEvent[] = []
      let at = { x: mouth.x - dir.x * 5, z: mouth.z - dir.z * 5 }
      while ((at.x - mouth.x) * dir.x + (at.z - mouth.z) * dir.z < 5) {
        const next = { x: at.x + dir.x * 0.1, z: at.z + dir.z * 0.1 }
        doorsMoved(room, { at, underground: h.pen }, { at: next, underground: h.pen }, events)
        if (distance(next, mouth) < 1.2) expect(doorOpen(h, next)).toBe(1)
        at = next
      }
      expect(doorOpen(h, at)).toBe(0)
      expect(events.filter((e) => e.kind === 'roomDoor' && e.hatch === i).map((e) => (e.kind === 'roomDoor' ? e.opens : null))).toEqual([true, false])
    })
  })

  it('do not stir for someone walking by along the wall', () => {
    const [, room] = rooms[0]!
    const h = room.hatches[0]!
    const [mouth, out] = tunnelLegs(h)[0]!
    const d = distance(mouth, out)
    const inward = { x: (mouth.x - out.x) / d, z: (mouth.z - out.z) / d }
    // Two and a half metres to its side, a metre from the wall.
    expect(doorOpen(h, { x: mouth.x + inward.x - inward.z * 2.6, z: mouth.z + inward.z + inward.x * 2.6 })).toBeLessThan(0.05)
    expect(ROOM.machineReachMetres).toBeLessThan(ROOM.reachMetres)
  })
})
