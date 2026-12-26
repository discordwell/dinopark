import { describe, expect, it } from 'vitest'
import type { GameEvent } from '../../contract/game.ts'
import type { RoomLevel } from '../../contract/room.ts'
import { PLAYER } from '../data/breach.ts'
import { ROOM } from '../data/room.ts'
import { TICK_SECONDS } from '../data/scale.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import { oneNight } from '../testing/oneNight.ts'
import { doorsLeft, doorsMoved } from './roomDoors.ts'
import { furnitureOf } from './roomFurniture.ts'
import { clearBelow, tunnelLegs, walkBelow } from './roomPlace.ts'

/** Every keeper room of the test parks. */
const rooms: [string, RoomLevel][] = (['compact', 'exposed', 'sprawling'] as const).flatMap((name) => {
  return oneNight(name).level.rooms!.map((r, z): [string, RoomLevel] => [`${name} zone ${z}`, r])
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
  // far-7, 2026-12-26: "startled me each time, then became noise; it robbed the place of some fear".
  it('of a hall on the island go up by themselves once in a night, and stay as he left them', () => {
    const room = { ...rooms[0]![1], hall: 'stables' as const }, [mouth, out] = tunnelLegs(room.hatches[0]!)[0]!, d = distance(mouth, out)
    const off = (m: number): { x: number; z: number } => ({ x: mouth.x + ((mouth.x - out.x) / d) * m, z: mouth.z + ((mouth.z - out.z) / d) * m })
    const events: GameEvent[] = []
    let doors: readonly number[] | undefined, left: readonly number[] | undefined
    const walk = (metres: readonly number[]): void => { for (const m of metres) for (let t = 0; t < 1; t += TICK_SECONDS) { left = doorsLeft(room, left, off(m), undefined); doors = doorsMoved(room, doors, off(m), TICK_SECONDS, events, undefined, undefined, left) } }
    walk([8, 3, 8, 3, -4, 3, 8])
    expect(doors![0]).toBe(1)
    // Up the ladder and down again: it stands open, and nobody hears it.
    doors = undefined
    walk([-9])
    expect(doors![0]).toBe(1)
    expect(events.filter((e) => e.kind === 'roomDoor' && e.hatch === 0)).toHaveLength(1)
    // The one whose bolt went home behind him is down.
    for (let t = 0; t < 1; t += TICK_SECONDS) doors = doorsMoved(room, doors, off(8), TICK_SECONDS, events, room.hatches[0]!.pen, undefined, left)
    expect(doors![0]).toBe(0)
  })
  // two-1, 1586: one stood before a door that had groaned and looked shut "for four seconds, until I stood on its sill".
  it('are up before you reach them at a run, go all the way up while you stand there, and come down behind you, heard once each', () => {
    const [, room] = rooms[0]!
    room.hatches.forEach((h, i) => {
      const [mouth, out] = tunnelLegs(h)[0]!
      const d = distance(mouth, out)
      const dir = { x: (mouth.x - out.x) / d, z: (mouth.z - out.z) / d }
      const events: GameEvent[] = []
      let doors: readonly number[] | undefined
      const step = PLAYER.sprint * TICK_SECONDS
      let at = { x: mouth.x - dir.x * 5, z: mouth.z - dir.z * 5 }
      while ((at.x - mouth.x) * dir.x + (at.z - mouth.z) * dir.z < 5) {
        at = { x: at.x + dir.x * step, z: at.z + dir.z * step }
        doors = doorsMoved(room, doors, at, TICK_SECONDS, events)
        if (distance(at, mouth) < 0.4) expect(doors[i]).toBeGreaterThan(0.8)
      }
      for (let t = 0; t < 1; t += TICK_SECONDS) doors = doorsMoved(room, doors, at, TICK_SECONDS, events)
      expect(doors![i]).toBe(0)
      // Stood three metres off, it goes up whole.
      const before = { x: mouth.x + dir.x * 3, z: mouth.z + dir.z * 3 }
      for (let t = 0; t < 1; t += TICK_SECONDS) doors = doorsMoved(room, doors, before, TICK_SECONDS, [])
      expect(doors![i]).toBe(1)
      expect(events.filter((e) => e.kind === 'roomDoor' && e.hatch === i).map((e) => (e.kind === 'roomDoor' ? e.opens : null))).toEqual([true, false])
    })
  })

})
