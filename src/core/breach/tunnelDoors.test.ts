/**
 * Four players who knew nothing (2026-12-31): every door of a keepers' hall in his tunnels, fourteen of fourteen, stood behind the tunnel's wall, and a hand lay on concrete ("my hand reaching at a bare wall"). Two walked by and never knew.
 */
import { describe, expect, it } from 'vitest'
import { IDLE_INPUT, type BreachState } from '../../contract/breach.ts'
import { advanceBreach } from '../acts/breach.ts'
import type { BreachAct, GameEvent } from '../../contract/game.ts'
import type { HallWay } from '../../contract/room.ts'
import { TICK_HZ } from '../data/scale.ts'
import { signedDistance } from '../geom/shapes.ts'
import { add, distance, forward, scale, sub, type Vec2 } from '../geom/vec2.ts'
import { clear } from '../ground/sight.ts'
import { groundAt } from '../ground/world.ts'
import { floorBelow, withHalls } from '../land/place/below.ts'
import { firstWith, isleWith, legTo } from '../testing/isleWith.ts'
import { atTheDoor } from '../testing/cut.ts'
import { pickUpMap } from './map.ts'
import { stepMapNight } from './mapNight.ts'
import { moveSeconds, wellShares } from './rooms.ts'
import { belowRoom } from '../view/roomView.ts'
import { beforeDoor, gateAt, inHisTunnel, opensToHim } from './roomPlace.ts'
import { usableOf } from './usable.ts'
import { waysDown } from './waysDown.ts'
import { hallMarks } from '../paper/hallMarks.ts'
import { downEntities, downLamps } from '../view/waysDownView.ts'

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
  it('the large mark of his pen stands at a round door that lets him down to it, and not over it, where the yard has only bars that open from inside (2026-12-29 to 2027-01-01)', () => {
    const { stair } = hallMarks(level, level.rooms![0]!)
    expect(waysDown(level).filter((w) => w.is === 'round' && w.zone === 0).map((w) => w.at)).toContainEqual(stair)
  })
  it('the large mark is where he goes next: in the tunnels at a door of the hall’s own, and with the wires out at the round door again (2027-01-01: below ground it drew two of four back to the door they had come in by)', () => {
    const room = level.rooms![0]!, above = hallMarks(level, room).stair, at = room.ways.map((w) => w.door.at)
    for (const w of doors) {
      const b = stands(w.door.before, floorBelow(below, w.door.before.x, w.door.before.z)!, w.door.at), out_ = { ...b, rooms: { ...b.rooms!, zones: b.rooms!.zones.map((z) => ({ ...z, thrownAt: 1 as never })) } }
      expect(hallMarks(level, room, b).stair).toEqual(w.door.at)
      expect(hallMarks(level, room, out_).stair).toEqual(above)
      // In the hall itself it is at one of its doors.
      expect(at).toContainEqual(hallMarks(level, room, { ...b, player: { ...b.player, at: room.lever.at, underground: w.id } } as BreachState).stair)
    }
    // And on the stair of the round door, from where the tunnel leads there.
    const round = waysDown(level).find((w) => w.is === 'round' && w.at.x === above.x && w.at.z === above.z)!, p = add(round.at, scale(round.out, -3)), stood = stands(p, floorBelow(below, p.x, p.z)!, round.at)
    expect(at).toContainEqual(hallMarks(level, room, stood).stair)
    // Above the ground, where it was.
    const over = add(round.at, scale(round.out, 12))
    expect(hallMarks(level, room, stands(over, groundAt(level, over), round.at)).stair).toEqual(above)
  })
  it('from the door on, on its ladder up or down, he is inside: no night, no rain (2027-01-01: "I was outdoors in the dark")', () => {
    for (const w of doors) for (const kind of ['up', 'down'] as const) {
      const n = level.rooms![0]!.ways.indexOf(w), o = out(w), [from, to] = kind === 'down' ? [w.door.before, w.at] : [w.at, w.door.before], long = moveSeconds({ kind }) * TICK_HZ
      let inside = 0
      for (let t = 1; t < long; t++) {
        const share = t / long, over = wellShares(level, { kind, zone: 0, n } as never, share).over, at = { x: from.x + (to.x - from.x) * over, z: from.z + (to.z - from.z) * over }, past = (at.x - w.door.at.x) * o.x + (at.z - w.door.at.z) * o.z
        const b = { ...stands(at, 0, w.at), tick: 1000 + t, rooms: { ...night.breach.rooms!, move: { kind, zone: 0, n, since: 1000, from, to } } } as unknown as BreachState, seen = belowRoom(level, { ...b, player: { ...b.player, underground: w.id } })
        if (past < -0.01) { expect(seen, `${kind}, ${share.toFixed(2)} of it`).toBe(true); inside++ }
      }
      expect(inside).toBeGreaterThan(long / 2)
    }
  })
  it('his hand never goes through a wall to a door behind it, nor between the bars of a ramp', () => {
    const pen = level.rooms![0]!.pens.find((h) => h.comesUp === true && h.hold !== 'out')!, d = below.doors.find((x) => x.pen === pen.pen)!, at = add(d.at, scale(d.out, -2)), b = stands(at, floorBelow(below, at.x, at.z)!, d.at), side = { x: -d.out.z, z: d.out.x }, mid = add(d.at, scale(d.out, -1))
    expect(gateAt(level, b.player, b.rooms)?.h.pen, 'from the stair behind it').toBe(pen.pen)
    const wall = { a: add(mid, scale(side, -3)), b: add(mid, scale(side, 3)), from: d.y - 3, to: d.y + 3 }, walled = { ...level, land: { ...level.land!, below: { ...below, walls: [...below.walls, wall] } } }
    expect(gateAt(walled, b.player, b.rooms)).toBeNull()
    for (const m of below.mouths) for (const w of doors) { const p = add(m.at, scale(m.out, 0.5)); expect(usableOf(level, stands(p, groundAt(level, p), w.door.at))?.kind).not.toBe('way') }
  })
})

// Island 26's hatchery, 2026-12-31: the nest's own way down lay over a tunnel. Its mound stood in that, shut, and he who stood before the nest had nothing under his hand.
it('a way down that lies on the ground over a tunnel is no door of that tunnel: he goes in from the ground, and nothing of it stands below', () => {
  const clearOf = (p: Vec2): boolean => level.geometry.colliders.every((c) => !c.blocksMove || signedDistance(c.shape, p).distance > 1.6) && Math.abs(groundAt(level, p)) < 0.3
  const lies = below.tunnels.flatMap((t) => { const [a, b] = [{ x: t.a[0], z: t.a[1] }, { x: t.b[0], z: t.b[1] }], long = distance(a, b), dir = scale(sub(b, a), 1 / Math.max(long, 1e-6)), at = add(a, scale(dir, 3)), before = add(a, scale(dir, 4.3)); return long > 7 && clearOf(at) && clearOf(before) ? [{ at, before, facing: Math.atan2(-(at.x - before.x), -(at.z - before.z)) }] : [] })
  expect(lies.length).toBeGreaterThan(0)
  for (const door of lies) {
    const way: HallWay = { ...level.rooms![0]!.ways[0]!, door, own: 'nest' }, its = { ...level, rooms: [{ ...level.rooms![0]!, ways: [way] }] }
    expect(floorBelow(below, door.before.x, door.before.z), 'there is a tunnel under it').toBeDefined()
    expect([inHisTunnel(its, way), beforeDoor(its, way)]).toEqual([false, groundAt(level, door.before)])
    expect(usableOf(its, stands(door.before, groundAt(level, door.before), door.at))?.kind, 'from the ground').toBe('way')
    expect(usableOf(its, stands(door.before, floorBelow(below, door.before.x, door.before.z)!, door.at))?.kind, 'from the tunnel').not.toBe('way')
    expect(withHalls({ ...below, halls: [] }, [door]).halls).toEqual([])
  }
})

describe('the bars of a ramp', () => {
  /** That ramp as if it came up on the town's side of the gate: the gate put where its slope ends. */
  const pastTheGate = (m: (typeof below.mouths)[number]): typeof level => { const yaw = Math.atan2(m.out.x, m.out.z); return { ...level, way: { ...level.way!, town: { ...level.way!.town, gate: { ...level.way!.town.gate, at: add(m.at, scale(m.out, m.long - 1)), yaw } } } } }
  it('have his hand from as far as the hall’s door beside them, and E held from there takes him up to them and winds them (2027-01-01: "no hand comes up", 1.9 metres off)', () => {
    for (const m of below.mouths.filter((x) => opensToHim(level, stands(x.at, 0, x.at), x))) {
      const from = add(m.at, scale(m.out, -2.8)), b = stands(from, m.y, m.at)
      expect(usableOf(level, b)?.kind).toBe('arch')
      let act: BreachAct = { ...night, breach: { ...b, useHeld: false } }
      for (let i = 0; i < 6 * TICK_HZ; i++) { const r = advanceBreach(act, { ...IDLE_INPUT, use: true }); if (!r.ok || r.state.act !== 'breach') throw new Error('no step'); act = r.state }
      expect(act.breach.rooms!.arches![below.mouths.indexOf(m)]).toBe(1)
      expect(distance(act.breach.player.at, m.at)).toBeLessThan(2.8)
    }
  })
  it('are wound up from inside; from outside they rattle under his hand, and so they do from inside where they lead past the zone’s shut gate, till that opens', () => {
    for (const m of below.mouths) {
      const slope = add(m.at, scale(m.out, 0.9)), from = usableOf(level, stands(slope, groundAt(level, slope), m.at))
      expect(from?.kind === 'locked' ? from.thing.what : from?.kind, 'from outside').toBe('bars')
      const past = pastTheGate(m), b = stands(add(m.at, scale(m.out, -0.9)), m.y, m.at), shut = usableOf(past, b)
      expect(opensToHim(past, b, m)).toBe(false)
      expect(shut?.kind === 'locked' ? shut.thing.what : shut?.kind, 'past the gate').toBe('bars')
      expect(usableOf(past, { ...b, mapNight: { ...b.mapNight!, gateUnlocked: b.tick } })?.kind, 'the gate’s sensors seen to').toBe('arch')
    }
    // Most of a zone's ramps lead into the zone.
    const b = stands(below.mouths[0]!.at, 0, below.mouths[0]!.at), free = below.mouths.filter((m) => opensToHim(level, b, m))
    expect(free.length).toBeGreaterThan(0)
    for (const m of free) expect(usableOf(level, stands(add(m.at, scale(m.out, -0.9)), m.y, m.at))?.kind, 'into the zone').toBe('arch')
  })
  it('he says that the gate is locked at the gate, and not in the tunnel under it', () => {
    const t = below.tunnels[0]!, at = { x: (t.a[0] + t.b[0]) / 2, z: (t.a[1] + t.b[1]) / 2 }, { gate } = level.way!.town, way = { ...level.way!, town: { ...level.way!.town, at, gate: { ...gate, at: add(at, scale(forward(gate.yaw), -1)) } } }
    const says = (feet: number, land: typeof level.land): boolean => {
      const b = stands(at, feet, at), long = (b.tick - 200 * TICK_HZ) as typeof b.tick, events: GameEvent[] = []
      const now = { ...b, map: b.map ?? pickUpMap(level, b.tick), mapNight: { ...b.mapNight!, armedAt: long, wrecksFound: long, radioAt: long, gateFound: long, lockdown: { tick: long, at: 'airfield' as const } } }
      stepMapNight({ ...level, land: land!, way }, now, now, false, events)
      return events.some((e) => e.kind === 'gateStill')
    }
    expect(says(t.a[2], { ...level.land!, below: { ...below, tunnels: [] } }), 'with no tunnel there').toBe(true)
    expect(says(t.a[2], level.land)).toBe(false)
  })
})

describe('the small lamp over every door that leads to a keepers’ hall', () => {
  const downs = waysDown(level)
  it('hangs over every one of them, once: the hall’s own, the round doors of the pens from which one comes to it, the ramps', () => {
    for (const w of doors) expect(downs.filter((d) => d.is === 'tunnel' && distance(d.at, w.door.at) < 0.1).length).toBe(1)
    expect(downs.some((d) => d.is === 'round')).toBe(true)
    expect(downs.some((d) => d.is === 'bars')).toBe(true)
  })
  it('burns before it, where nothing stands between that and its door', () => {
    for (const d of downs) {
      const eye = add(d.at, scale(d.out, 2)), feet = d.is === 'tunnel' ? d.floor : groundAt(level, eye), b = stands(eye, feet, d.at), lamp = downLamps(level, b).find((l) => distance(l.at, d.glass) < 0.1)!
      expect(lamp, `${d.is} at ${d.at.x},${d.at.z}`).toBeDefined()
      expect(clear(level, { ...d.glass }, { ...add(d.at, scale(d.out, 0.34)), y: d.floor + 1.6 }), `its light on the door, ${d.is}`).toBe(true)
      expect(downEntities(level, b).filter((e) => distance(e.at, d.at) < 0.1).length).toBe(1)
    }
  })
})
