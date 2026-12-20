/**
 * lane/room, 2026-12-20: prototype 1's zone room as the frame draws it (roomView.ts): nothing of it without `&room=1`; with
 * it the mast, the room and its tunnels, the pens' fences whole and open at their keeper's gates, the eye below ground, the
 * rain gone there, and the E key cap once at the wheel and once at the lever.
 */
import { describe, expect, it } from 'vitest'
import { assetSpec } from '../../contract/asset-names.ts'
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

const standIns = (keys: readonly { readonly asset: string }[]) => keys.filter((e) => e.asset.startsWith('standin.room.'))
const placed = (p: Played, at: { x: number; z: number }, below: boolean): Played => ({
  ...p,
  act: { ...p.act, breach: { ...p.act.breach, actors: p.act.breach.actors.map((a) => ({ ...a, mode: 'dead' as const })), player: { ...p.act.breach.player, at, inside: null, underground: below ? room.hatches[out]!.pen : null } } },
})

describe('the room in the frame', () => {
  it('without &room=1 nothing of it is drawn', () => {
    expect(standIns(breachScenery(mapped.level, mapped.park).entities)).toEqual([])
    const view = breachView(mapped, [])
    expect(standIns(view.entities)).toEqual([])
    expect(view.room).toBeUndefined()
  })

  it('with it: the mast, the room, a tunnel, cap and ladder a hatch; the fences of its pens stop either side of each keeper\'s gate', () => {
    const scenery = breachScenery(roomed.act.level, roomed.act.park).entities
    const count = (asset: string) => scenery.filter((e) => e.asset === asset).length
    expect([count('standin.room.mast'), count('standin.room.floor'), count('standin.room.tunnel'), count('standin.room.cap'), count('standin.room.ladder')]).toEqual([1, 1, 3, 6, 3]) // a cap at each tunnel's end and a lintel over each mouth
    expect(count('standin.room.wall')).toBeGreaterThanOrEqual(4)
    // The hand's walk, 2026-12-20 (frame 079): over each mouth a lintel closes the room's wall from the tunnel's ceiling up
    // past the room's, so nothing above ground shows through the gap.
    for (const [i, h] of room.hatches.entries()) {
      const lintel = scenery.find((e) => e.key === `room:lintel:${i}`)
      expect(lintel).toBeDefined()
      expect(distance({ x: lintel!.at.x, z: lintel!.at.z }, h.mouth)).toBeLessThan(1e-9)
      expect(lintel!.at.y).toBeCloseTo(-ROOM.floorDepthMetres + ROOM_LOOK.tunnelHeightMetres, 9)
      expect(lintel!.at.y + assetSpec('standin.room.cap').size[1]).toBeGreaterThanOrEqual(-ROOM.floorDepthMetres + assetSpec('standin.room.floor').size[1])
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

  it('above ground the hatches and keeper\'s gates stand in the frame, the out pen\'s bent; below, the eye on the tunnel\'s floor, no rain, each hatch\'s glass', () => {
    const above = breachView(roomed.act, [])
    expect(above.room?.below).toBe(false)
    expect(above.rain).toBe(true)
    expect(above.entities.filter((e) => e.asset === 'standin.room.wicket').map((e) => e.clip)).toEqual(room.hatches.map((h) => (h.hold === 'out' ? 'bent' : 'closed')))
    expect(above.entities.filter((e) => e.asset === 'standin.room.hatch').length).toBe(3)
    const p = placed(roomed, room.hatches[out]!.at, true)
    const below = breachView(p.act, [])
    expect(below.room?.below).toBe(true)
    expect(below.camera.at.y).toBeCloseTo(PLAYER.eyeHeight - ROOM.floorDepthMetres, 6)
    expect(below.rain).toBe(false)
    expect(below.entities.filter((e) => e.asset === 'standin.room.glass').length).toBe(3)
    expect(below.lamps.some((l) => l.key.startsWith('lamp:room:'))).toBe(true)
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
    expect(breachView(p.act, []).entities.find((e) => e.asset === 'standin.room.panel')?.clip).toBe('dead')
  })
})
