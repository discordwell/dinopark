/**
 * Four players who knew nothing (2026-12-31): every door of a keepers' hall in his tunnels, fourteen of fourteen, stood behind the tunnel's wall, and a hand lay on concrete ("my hand reaching at a bare wall"). Two walked by and never knew.
 */
import { describe, expect, it } from 'vitest'
import type { BreachState } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { HallWay } from '../../contract/room.ts'
import { add, distance, scale, type Vec2 } from '../geom/vec2.ts'
import { clear } from '../ground/sight.ts'
import { groundAt } from '../ground/world.ts'
import { floorBelow } from '../land/place/below.ts'
import { firstWith, isleWith, legTo } from '../testing/isleWith.ts'
import { atTheDoor } from '../testing/cut.ts'
import { gateAt, inHisTunnel } from './roomPlace.ts'
import { usableOf } from './usable.ts'

/** An island whose landing has a hall's door in the wall of a tunnel, and a ramp. */
const night: BreachAct = firstWith(5, (n) => {
  const act = legTo(isleWith(() => true, 10, n, { keepers: 'tunnel' }), 'landing')
  return act.level.rooms![0]!.ways.some((w) => inHisTunnel(act.level, w)) && act.level.land!.below!.mouths.length > 0 ? act : null
}, 6)
const { level } = night, below = level.land!.below!, doors = level.rooms![0]!.ways.filter((w) => inHisTunnel(level, w))
const out = ({ door: { at, before } }: HallWay): Vec2 => scale({ x: before.x - at.x, z: before.z - at.z }, 1 / distance(at, before))
/** He stands there, whole, with nothing alive about, and looks at a place. */
const stands = (at: Vec2, feet: number, to: Vec2, more: Partial<BreachState> = {}): BreachState => {
  const b = atTheDoor(night).breach
  return { ...b, opening: null, armed: true, phase: 'crossing', hurt: undefined, actors: b.actors.map((a) => ({ ...a, mode: 'dead' as const })), ...more, player: { ...b.player, at, feet, yaw: Math.atan2(-(to.x - at.x), -(to.z - at.z)), pitch: 0, inside: null, underground: null, stance: 'walk' } } as BreachState
}

describe('the door of a keepers’ hall in the wall of a tunnel', () => {
  it('has no wall through it, is seen from before it, and his hand goes to it', () => {
    for (const w of doors) {
      const { at, before } = w.door, o = out(w), floor = floorBelow(below, before.x, before.z)!, off = (p: Vec2): number => Math.abs((p.x - at.x) * o.x + (p.z - at.z) * o.z), along = (p: Vec2): number => (p.z - at.z) * o.x - (p.x - at.x) * o.z
      const through = below.walls.filter((x) => off(x.a) < 0.3 && off(x.b) < 0.3 && Math.min(along(x.a), along(x.b)) < 0.9 && Math.max(along(x.a), along(x.b)) > -0.9)
      expect(through, `a wall through the door at ${at.x},${at.z}`).toEqual([])
      expect(clear(level, { ...before, y: floor + 1.62 }, { ...add(at, scale(o, 0.2)), y: floor + 1.2 })).toBe(true)
      expect(usableOf(level, stands(before, floor, at))?.kind).toBe('way')
    }
  })
  it('and nobody walks out through it into the ground: it is shut', () => {
    for (const w of doors) { const floor = floorBelow(below, w.door.before.x, w.door.before.z)!, o = out(w); expect(clear(level, { ...w.door.before, y: floor + 1.2 }, { ...add(w.door.at, scale(o, -0.5)), y: floor + 1.2 })).toBe(false) }
  })
  it('his hand never goes through a wall to a door behind it, nor between the bars of a ramp', () => {
    const pen = level.rooms![0]!.pens.find((h) => h.comesUp === true && h.hold !== 'out')!, d = below.doors.find((x) => x.pen === pen.pen)!, at = add(d.at, scale(d.out, -2)), b = stands(at, floorBelow(below, at.x, at.z)!, d.at), side = { x: -d.out.z, z: d.out.x }, mid = add(d.at, scale(d.out, -1))
    expect(gateAt(level, b.player, b.rooms)?.h.pen, 'from the stair behind it').toBe(pen.pen)
    const wall = { a: add(mid, scale(side, -3)), b: add(mid, scale(side, 3)), from: d.y - 3, to: d.y + 3 }, walled = { ...level, land: { ...level.land!, below: { ...below, walls: [...below.walls, wall] } } }
    expect(gateAt(walled, b.player, b.rooms)).toBeNull()
    for (const m of below.mouths) for (const w of doors) { const p = add(m.at, scale(m.out, 0.5)); expect(usableOf(level, stands(p, groundAt(level, p), w.door.at))?.kind).not.toBe('way') }
  })
})
