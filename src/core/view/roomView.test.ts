/**
 * lane/room, 2026-12-20: prototype 1's zone room as the frame draws it (roomView.ts): nothing of it without `&room=1`; with
 * it the mast, the room and its tunnels, the pens' fences whole and open at their keeper's gates, the eye below ground, the
 * rain gone there, and the E key cap once at the wheel and once at the lever.
 */
import { describe, expect, it } from 'vitest'
import { IDLE_INPUT } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { Seed } from '../../contract/ids.ts'
import { withWay } from '../breach/mapNight.ts'
import { withRoom } from '../breach/room.ts'
import { ROOM, ROOM_LOOK } from '../data/room.ts'
import { NIGHT_PRINT } from '../data/look.ts'
import { PLAYER } from '../data/breach.ts'
import { nightOf } from '../frontback/night.ts'
import { distance } from '../geom/vec2.ts'
import { tunnelLegs } from '../breach/roomPlace.ts'
import { ART, PLATES } from './roomPieces.ts'
import { penPlateVariant } from '../../assets/looks/brochure/wildlife.ts'
import { fromCheckpoint, hold, type Played } from '../scripted/roomBot.ts'
import { atTheDoor } from '../testing/cut.ts'
import { referencePark } from '../testing/referenceParks.ts'
import { breachScenery, breachView } from './firstPersonView.ts'
import { keycapsOf } from './keycaps.ts'

const found = referencePark('compact')
const door = (): BreachAct => atTheDoor(nightOf(found.park, found.seed as Seed).act)
const mapped = fromCheckpoint(withWay(door(), 'map')).act
const roomed = fromCheckpoint(withRoom(withWay(door(), 'map')))
const room = roomed.act.level.room!
const out = room.hatches.findIndex((h) => h.hold === 'out')

const pieces = (keys: readonly { readonly asset: string; readonly key: string }[]) => keys.filter((e) => e.key.startsWith('room:'))
const placed = (p: Played, at: { x: number; z: number }, below: boolean): Played => ({
  ...p,
  act: { ...p.act, breach: { ...p.act.breach, actors: p.act.breach.actors.map((a) => ({ ...a, mode: 'dead' as const })), player: { ...p.act.breach.player, at, inside: null, underground: below ? room.hatches[out]!.pen : null } } },
})

it('a pen\'s plate is the one the kit prints on its gate', () => {
  expect(PLATES.map((s, i) => penPlateVariant(s) - 200 === i)).toEqual(PLATES.map(() => true))
})

describe('the room in the frame', () => {
  it('without &room=1 nothing of it is drawn', () => {
    expect(pieces(breachScenery(mapped.level, mapped.park).entities)).toEqual([])
    const view = breachView(mapped, [])
    expect(pieces(view.entities)).toEqual([])
    expect(view.room).toBeUndefined()
  })

  it('with it: the mast, the room, a tunnel to the foot of each hatch; the fences of its pens stop either side of each keeper\'s gate', () => {
    const scenery = breachScenery(roomed.act.level, roomed.act.park).entities
    const count = (asset: string) => scenery.filter((e) => e.asset === asset).length
    expect([count(ART.mast), count(ART.floor), count(ART.shaft)]).toEqual([1, 1, 3])
    // Wherever you can stand in a tunnel a piece of it stands round you, so nothing above ground shows (the hand's walk, 2026-12-20, frame 079).
    const round = scenery.filter((e) => ([ART.tunnel, ART.corner, ART.shaft] as string[]).includes(e.asset))
    for (const h of room.hatches) for (const [a, b] of tunnelLegs(h)) for (let t = 0; t <= 1; t += 0.01) {
      const p = { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t }
      expect(round.some((e) => {
        const [dx, dz] = [p.x - e.at.x, p.z - e.at.z]
        const [x, z] = [dx * Math.cos(e.facing) - dz * Math.sin(e.facing), dx * Math.sin(e.facing) + dz * Math.cos(e.facing)]
        if (e.asset === ART.shaft) return Math.abs(x) <= 1.5 && z >= -1.5 && z <= 2.5 + 1e-6
        return Math.abs(x) <= (e.length ?? 3.2) / 2 + 1e-6 && Math.abs(z) <= 1.6 + 1e-6
      }), `pen ${h.pen} at ${t}`).toBe(true)
    }
    for (const h of room.hatches) {
      const fences = scenery.filter((e) => e.key.startsWith(`pen:${h.pen}:fence:`) && e.length !== null)
      expect(fences.length).toBeGreaterThan(0)
      // No fence bay stands across the gate's span.
      for (const e of fences) {
        const alongX = Math.abs(Math.sin(e.facing)) < 0.5
        const [along, across, gAlong, gAcross] = alongX ? [e.at.x, e.at.z, h.gate.at.x, h.gate.at.z] : [e.at.z, e.at.x, h.gate.at.z, h.gate.at.x]
        if (Math.abs(across - gAcross) > 0.5) continue
        expect(Math.abs(gAlong - along)).toBeGreaterThanOrEqual(e.length! / 2 + ROOM_LOOK.wicketSpanMetres / 2 - 1e-6)
      }
    }
    // Each pen's gate stands shut.
    expect(scenery.filter((e) => e.asset === 'gate.pen' && room.hatches.some((h) => e.key === `pen:${h.pen}:gate`)).map((e) => e.clip)).toEqual(['closed', 'closed', 'closed'])
  })

  it('above ground the hatches and keeper\'s gates stand in the frame, the out pen\'s bent; below, the eye on the tunnel\'s floor, no rain, each hatch\'s window', () => {
    const above = breachView(roomed.act, [])
    expect(above.room?.below).toBe(false)
    expect(above.rain).toBe(true)
    expect(above.entities.filter((e) => e.asset === ART.wicket).map((e) => e.clip)).toEqual(room.hatches.map((h) => (h.hold === 'out' ? 'bent' : 'closed')))
    expect(above.entities.filter((e) => e.asset === ART.hatch).length).toBe(3)
    const p = placed(roomed, room.hatches[out]!.at, true)
    const below = breachView(p.act, [])
    expect(below.room?.below).toBe(true)
    expect(below.camera.at.y).toBeCloseTo(PLAYER.eyeHeight - ROOM.floorDepthMetres, 6)
    expect(below.rain).toBe(false)
    // The windows show grass and rain with nothing at them, and the animal that stands there when one does (09 rule 7).
    expect(below.entities.filter((e) => e.asset === ART.hatch).map((e) => e.variant)).toEqual([1, 1, 1])
    const raptor = roomed.act.breach.actors.find((a) => a.kind === 'velociraptor')!
    const watch = { ...p.act, breach: { ...p.act.breach, actors: p.act.breach.actors.map((a) => (a.id === raptor.id ? { ...a, mode: 'rest' as const, at: room.hatches[out]!.at } : a)) } }
    expect(breachView(watch, []).entities.filter((e) => e.asset === ART.hatch).map((e) => e.variant)).toEqual(room.hatches.map((_, i) => (i === out ? 2 : 1)))
  })

  it('the E key cap shows at a hatch\'s wheel until a wheel is turned all the way, and at the lever until it is thrown', () => {
    const h = room.hatches[out]!
    let p = placed(roomed, h.at, false)
    expect(keycapsOf(p.act)).toEqual([expect.objectContaining({ keys: ['E'], hold: true })])
    p = hold(p, ROOM.wheelSeconds, { ...IDLE_INPUT, use: true })
    p = hold(p, 0.2)
    expect(p.act.breach.room!.wheels[out]).toBe(ROOM.wheelSeconds)
    expect(keycapsOf(p.act).filter((k) => k.at !== null && distance({ x: k.at.x, z: k.at.z }, h.at) < 1)).toEqual([])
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
    p = hold(p, ROOM.leverSeconds + 0.1, { use: true })
    expect(p.act.breach.room!.thrownAt).toBeDefined()
    expect(keycapsOf(p.act)).toEqual([])
    expect(breachView(p.act, []).entities.find((e) => e.asset === ART.clear)?.clip).toBe('dead')
  })

  it('from below, E takes the eye up the ladder to the lid\'s window, and walking off takes it down again', () => {
    const h = room.hatches[out]!
    const foot = placed(roomed, h.at, true)
    const eyeOf = (p: Played) => breachView(p.act, []).camera
    const standing = eyeOf(foot).at.y
    let p = hold(foot, 0.1, { use: true })
    p = hold(p, 1)
    expect(eyeOf(p).at.y).toBeGreaterThan(standing + 4)
    // Looking up at the glass.
    expect(eyeOf(p).pitch).toBeGreaterThan(0.6)
    const off = placed(p, { x: h.at.x + (h.mouth.x - h.at.x) * 0.1, z: h.at.z + (h.mouth.z - h.at.z) * 0.1 }, true)
    expect(eyeOf({ ...off, act: { ...off.act, breach: { ...off.act.breach, room: p.act.breach.room! } } }).at.y).toBeCloseTo(standing, 6)
  })
})

describe('the all-clear among several rooms', () => {
  it('its little gate has a bolt for each room, and which are drawn is told in every one of them', () => {
    const many = fromCheckpoint(withWay(atTheDoor(nightOf(found.park, found.seed as Seed).act), 'map', { rooms: true })).act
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
