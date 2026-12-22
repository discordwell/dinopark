/**
 * The keeper rooms as the frame draws them (roomView.ts): nothing of them on any other night; on the one night the pens' fences whole
 * and open at their keeper's gates, the zone you are under and its tunnels round you, the eye below ground, the rain gone
 * there, the E key cap once at the wheel and once at the all-clear, and the bolts on its little gate.
 */
import { describe, expect, it } from 'vitest'
import type { Seed } from '../../contract/ids.ts'
import { withWay } from '../breach/mapNight.ts'
import { ALL_CLEAR, ROOM, ROOM_LOOK } from '../data/room.ts'
import { NIGHT_PRINT } from '../data/look.ts'
import { PLAYER } from '../data/breach.ts'
import { nightOf } from '../frontback/night.ts'
import { distance } from '../geom/vec2.ts'
import { groundAt } from '../ground/world.ts'
import { depthUnder, tunnelLegs } from '../breach/roomPlace.ts'
import { ART } from './roomPieces.ts'
import { fromCheckpoint, hold, type Played } from '../scripted/roomBot.ts'
import { atTheDoor } from '../testing/cut.ts'
import { oneNight } from '../testing/oneNight.ts'
import { referencePark } from '../testing/referenceParks.ts'
import { breachScenery, breachView } from './firstPersonView.ts'
import { keycapsOf } from './keycaps.ts'

const roomed = fromCheckpoint(oneNight('compact'))
const { level } = roomed.act
const zone = level.rooms!.findIndex((r) => r.hatches.some((h) => h.hold === 'out' && h.fence === 'whole'))
const room = level.rooms![zone]!
const out = room.hatches.findIndex((h) => h.hold === 'out')

/** You put down at a place, above ground or below it, every animal dead. */
const placed = (p: Played, at: { x: number; z: number }, below: boolean): Played => {
  const { feet: _f, ...player } = p.act.breach.player
  return { ...p, act: { ...p.act, breach: { ...p.act.breach, actors: p.act.breach.actors.map((a) => ({ ...a, mode: 'dead' as const })), player: { ...player, at: { x: at.x, z: at.z }, inside: null, underground: below ? room.hatches[out]!.pen : null } } } }
}
const seen = (p: Played) => breachView(p.act, []).entities

describe('the rooms in the frame', () => {
  it("on the map's night without them nothing of them is drawn", () => {
    const found = referencePark('compact')
    const mapped = fromCheckpoint(withWay(atTheDoor(nightOf(found.park, found.seed as Seed).act), 'map')).act
    const view = breachView(mapped, [])
    expect(view.entities.filter((e) => e.key.startsWith('zone'))).toEqual([])
    expect(view.room).toBeUndefined()
  })

  it("the fences of its pens stop either side of each keeper's gate, and each pen's gate stands shut", () => {
    const scenery = breachScenery(level, roomed.act.park).entities
    for (const h of level.rooms!.flatMap((r) => r.hatches.filter((x) => x.fence === 'whole'))) {
      const fences = scenery.filter((e) => e.key.startsWith(`pen:${h.pen}:fence:`) && e.length !== null)
      expect(fences.length).toBeGreaterThan(0)
      for (const e of fences) {
        const alongX = Math.abs(Math.sin(e.facing)) < 0.5
        const [along, across, gAlong, gAcross] = alongX ? [e.at.x, e.at.z, h.gate.at.x, h.gate.at.z] : [e.at.z, e.at.x, h.gate.at.z, h.gate.at.x]
        if (Math.abs(across - gAcross) > 0.5) continue
        expect(Math.abs(gAlong - along)).toBeGreaterThanOrEqual(e.length! / 2 + ROOM_LOOK.wicketSpanMetres / 2 - 1e-6)
      }
      expect(scenery.filter((e) => e.asset === 'gate.pen' && e.key === `pen:${h.pen}:gate`).map((e) => e.clip)).toEqual(['closed'])
    }
  })

  it('below, wherever you can stand in a tunnel a piece of it stands round you', () => {
    // So nothing above ground shows (the hand's walk, 2026-12-20, frame 079).
    const round = seen(placed(roomed, room.hatches[out]!.at, true)).filter((e) => ([ART.tunnel, ART.corner, ART.shaft] as string[]).includes(e.asset))
    for (const h of room.hatches) for (const [a, b] of tunnelLegs(h)) for (let t = 0; t <= 1; t += 0.01) {
      const p = { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t }
      expect(round.some((e) => {
        const [dx, dz] = [p.x - e.at.x, p.z - e.at.z]
        const [x, z] = [dx * Math.cos(e.facing) - dz * Math.sin(e.facing), dx * Math.sin(e.facing) + dz * Math.cos(e.facing)]
        if (e.asset === ART.shaft) return Math.abs(x) <= 1.5 && z >= -1.5 && z <= 2.5 + 1e-6
        return Math.abs(x) <= (e.length ?? 3.2) / 2 + 1e-6 && Math.abs(z) <= 1.6 + 1e-6
      }), `pen ${h.pen} at ${t}`).toBe(true)
    }
  })

  it("above ground the empty pen's gate stands bent; below, the eye is on the tunnel's floor, no rain falls, and each pane shows what stands over it", () => {
    const h = room.hatches[out]!
    const above = breachView(placed(roomed, h.at, false).act, [])
    expect(above.room?.below).toBe(false)
    expect(above.entities.find((e) => e.key === `zone${zone}:room:wicket:${out}`)?.clip).toBe('bent')
    expect(above.entities.find((e) => e.key === `zone${zone}:room:hatch:${out}`)?.at.y).toBeCloseTo(groundAt(level, h.at), 6)
    const p = placed(roomed, h.at, true)
    const below = breachView(p.act, [])
    expect(below.room?.below).toBe(true)
    expect(below.camera.at.y).toBeCloseTo(PLAYER.eyeHeight - ROOM.floorDepthMetres - depthUnder(level, room), 6)
    expect(below.rain).toBe(false)
    expect(below.entities.filter((e) => e.asset === ART.hatch).map((e) => e.variant)).toEqual(room.hatches.map(() => 1))
    const raptor = roomed.act.breach.actors.find((a) => a.kind === 'velociraptor')!
    const watch: Played = { ...p, act: { ...p.act, breach: { ...p.act.breach, actors: p.act.breach.actors.map((a) => (a.id === raptor.id ? { ...a, mode: 'rest' as const, at: h.at } : a)) } } }
    expect(seen(watch).filter((e) => e.asset === ART.hatch).map((e) => e.variant)).toEqual(room.hatches.map((_, i) => (i === out ? 2 : 1)))
  })

  it("the E key cap shows at a hatch's wheel until one is turned all the way, and at the all-clear until it is signalled", () => {
    const h = room.hatches[out]!
    let p = placed(roomed, { x: h.at.x + 1.4, z: h.at.z }, false)
    expect(keycapsOf(p.act)).toEqual([expect.objectContaining({ keys: ['E'], hold: true })])
    p = hold(p, ROOM.wheelSeconds, { use: true })
    expect(p.act.breach.rooms!.zones[zone]!.wheels[out]).toBe(ROOM.wheelSeconds)
    p = placed(p, room.lever.at, true)
    expect(keycapsOf(p.act)).toEqual([expect.objectContaining({ keys: ['E'], hold: true })])
    // The step-mode walk, 2026-12-20 (frame 271): walked up to the panel, its E went over the frame's top. From against
    // the panel's face, looking level, the cap stands inside the frame's height.
    const toWall = { x: -Math.sin(room.lever.facing), z: -Math.cos(room.lever.facing) }
    const close = ROOM.leverOffWallMetres - ROOM.panel.deepMetres - PLAYER.radius
    const near = placed(p, { x: room.lever.at.x + toWall.x * close, z: room.lever.at.z + toWall.z * close }, true)
    const cap = keycapsOf(near.act)[0]!.at!
    const eye = breachView(near.act, []).camera.at
    const up = Math.atan2(Math.abs(cap.y - eye.y), Math.hypot(cap.x - eye.x, cap.z - eye.z))
    expect(up).toBeLessThan(((NIGHT_PRINT.fovDegrees / 2) * Math.PI) / 180 * 0.8)
    p = hold(p, ALL_CLEAR.seconds + 0.1, { use: true })
    expect(p.act.breach.rooms!.zones[zone]!.thrownAt).toBeDefined()
    expect(keycapsOf(p.act)).toEqual([])
    expect(seen(p).find((e) => e.asset === ART.clear)?.clip).toBe('dead')
  })
})

describe('the all-clear among several rooms', () => {
  it('its little gate has a bolt for each room, and which are drawn is told in every one of them', () => {
    const many = roomed.act
    const zones = many.level.rooms!
    const under = (z: number, signalled: readonly number[]) => {
      const night = many.breach.rooms!
      const breach = { ...many.breach, player: { ...many.breach.player, at: zones[z]!.lever.at, inside: null, underground: zones[z]!.hatches[0]!.pen }, rooms: { ...night, zones: night.zones.map((x, i) => (signalled.includes(i) ? { ...x, thrownAt: many.breach.tick } : x)) } }
      return breachView({ ...many, breach }, []).entities.find((e) => e.asset === ART.clear)!
    }
    expect(zones.length).toBeGreaterThan(1)
    expect(under(0, []).variant).toBe(zones.length)
    expect(under(1, []).variant).toBe(zones.length + 10)
    expect(under(1, [0]).variant).toBe(zones.length + 10 + 100)
    expect([under(0, []).clip, under(0, [0]).clip]).toEqual(['on', 'dead'])
  })
})
