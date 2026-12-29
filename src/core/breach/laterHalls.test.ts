/** R448, R449: the small rooms under the later zones of a kind (data/laterHalls.ts): none like another while there is one left, and each is crossed from any door to its terminal. */
import { describe, expect, it } from 'vitest'
import type { ZoneHatch, ZoneRoom } from '../../contract/room.ts'
import { PLAYER } from '../data/breach.ts'
import { LATER, LATER_IDS, laterFor, type LaterId, type LaterKind } from '../data/laterHalls.ts'
import { ROOM } from '../data/room.ts'
import type { Vec2 } from '../geom/vec2.ts'
import { penId } from '../ids.ts'
import type { BreachState } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { HALL_WORK } from '../data/halls.ts'
import { TICK_HZ } from '../data/scale.ts'
import { hushed } from './animals/prowl.ts'
import { hallWorkAt, underDin, workPlace } from './hallAt.ts'
import { furnitureOf } from './roomFurniture.ts'
import { clearBelow } from './roomPlace.ts'

/** The room with its terminal's wall in the south, and a straight tunnel through each of the other three, so far along it from its middle. */
function roomOf(plan: LaterId, [west, east, north]: readonly [number, number, number]): ZoneRoom {
  const { long, wide } = LATER[plan].half
  const door = (pen: number, mouth: Vec2, out: Vec2): ZoneHatch => ({ pen: penId(pen), mouth, at: { x: mouth.x + 40 * out.x, z: mouth.z + 40 * out.z } }) as unknown as ZoneHatch
  return {
    room: { at: { x: 0, z: 0 }, half: { x: wide, z: long } }, lever: { at: { x: 0, z: long - ROOM.leverOffWallMetres }, facing: Math.PI }, hall: 'stables', plan,
    hatches: [door(1, { x: -wide, z: west }, { x: -1, z: 0 }), door(2, { x: wide, z: east }, { x: 1, z: 0 }), door(3, { x: north, z: -long }, { x: 0, z: -1 })],
  } as unknown as ZoneRoom
}
/** Whether he comes on his feet from a step inside each door to where he stands at the terminal. */
function crossed(room: ZoneRoom): boolean {
  const step = 0.2, { half } = room.room, key = (i: number, j: number): string => `${i},${j}`, at = (i: number, j: number): Vec2 => ({ x: room.lever.at.x + i * step, z: room.lever.at.z + j * step })
  const seen = new Set([key(0, 0)]), next: [number, number][] = [[0, 0]]
  for (let cell = next.pop(); cell !== undefined; cell = next.pop()) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
    const [i, j] = [cell[0] + a, cell[1] + b], p = at(i, j)
    if (seen.has(key(i, j)) || Math.abs(p.x) > half.x || Math.abs(p.z) > half.z || !clearBelow(room, p)) continue
    seen.add(key(i, j))
    next.push([i, j])
  }
  return room.hatches.every(({ mouth, at: far }) => {
    const p = { x: mouth.x - Math.sign(far.x - mouth.x), z: mouth.z - Math.sign(far.z - mouth.z) }
    return seen.has(key(Math.round((p.x - room.lever.at.x) / step), Math.round((p.z - room.lever.at.z) / step)))
  })
}

describe('the small rooms under the later zones of a kind', () => {
  it('are none like another in a night while there is one left, those of its own kind first', () => {
    for (const seed of [1, 2, 6]) for (const kind of ['woods', 'resort', 'hatchery'] as readonly LaterKind[]) {
      const had: LaterId[] = []
      for (let i = 0; i < LATER_IDS.length; i++) had.push(laterFor(kind, seed, had))
      expect(new Set(had).size).toBe(LATER_IDS.length)
      expect(laterFor(kind, seed, had), 'then the one longest ago').toBe(had[0])
    }
    expect(new Set([1, 2, 3].map((seed) => laterFor('woods', seed, []))).size, 'and each night begins with another').toBe(3)
  })
  it.each(LATER_IDS)('is crossed from any door to its terminal: %s', (plan) => {
    const { half: { long, wide }, corner } = LATER[plan], along = (reach: number): number[] => [-1, -0.5, 0, 0.5, 1].map((k) => k * (reach - corner))
    const shut: string[] = []
    let own = 0, tried = 0
    for (const west of along(long)) for (const east of along(long)) for (const north of along(wide)) {
      const room = roomOf(plan, [west, east, north])
      tried++
      if (!clearBelow(room, room.lever.at) || !crossed(room)) shut.push(`${west.toFixed(1)}, ${east.toFixed(1)}, ${north.toFixed(1)}`)
      if (furnitureOf(room).some((f) => f.kind === 'own')) own++
    }
    expect(shut).toEqual([])
    expect(own / tried, 'the piece that is its own has room by its walls').toBeGreaterThan(0.8)
  })
  it.each(LATER_IDS.filter((id) => LATER[id].work !== undefined))('is come to where his hand does what is done by hand in it: %s', (plan) => {
    const room = roomOf(plan, [0, 0, 0]), work = LATER[plan].work!, { at, facing } = workPlace(room, work), before = { x: at.x + Math.sin(facing) * (work.hand.out + 0.6), z: at.z + Math.cos(facing) * (work.hand.out + 0.6) }
    expect(clearBelow(room, before), 'he stands before it').toBe(true)
    expect(crossed({ ...room, lever: { ...room.lever, at: before } }), 'and comes there from every door').toBe(true)
    const level = { rooms: [room] } as unknown as BreachLevel, b = { player: { at: before, underground: penId(1) }, rooms: { zones: [{}] }, tick: 0 } as unknown as BreachState
    expect(hallWorkAt(level, b)?.zone).toBe(0)
  })
  it('cover what he does by their hatches while a machine runs in one, and a shot not', () => {
    const room = roomOf('saw', [0, 0, 0]), level = { rooms: [room] } as unknown as BreachLevel, { at } = room.hatches[0]!, far = { x: at.x - HALL_WORK.din.metres - 1, z: at.z }
    const left = (seconds: number, where: Vec2, done: number | undefined = 100): number => underDin(level, { rooms: { zones: [{ own: { share: 0, ...(done === undefined ? {} : { done }) } }] }, tick: 100 + seconds * TICK_HZ } as unknown as BreachState, where)
    expect([left(1, at), left(HALL_WORK.runs.drum - 1, at), left(HALL_WORK.runs.drum + 1, at), left(1, far)]).toEqual([HALL_WORK.din.leaves, HALL_WORK.din.leaves, 1, 1])
    expect(hushed([{ kind: 'step', at, metres: 10 }, { kind: 'shot', at, metres: 100 }], left(1, at)).map((s) => s.metres)).toEqual([10 * HALL_WORK.din.leaves, 100])
  })
  it('leave him a way of his own width between any two things that stand in them', () => {
    for (const plan of LATER_IDS) {
      const { solids } = LATER[plan]
      solids.forEach((a, i) => solids.slice(i + 1).forEach((b) => {
        const gap = Math.max(Math.abs(a.x - b.x) - (a.w + b.w) / 2, Math.abs(a.z - b.z) - (a.d + b.d) / 2)
        expect(gap, `${plan}: ${a.x},${a.z} and ${b.x},${b.z}`).toBeGreaterThan(2 * PLAYER.radius + 0.2)
      }))
    }
  })
})
