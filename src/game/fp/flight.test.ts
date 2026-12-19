import { describe, expect, it } from 'vitest'
import type { EntityView } from '../../contract/view.ts'
import { HELI_FLIGHT } from '../../core/data/look.ts'
import { createFlight } from './flight.ts'
import { heliPoints } from '../scene/points.ts'

const heli = { key: 'helicopter', asset: 'vehicle.helicopter', at: { x: 100, y: 8.01, z: 50 }, facing: 0, clip: 'idle', clipTime: 3, scale: 1, variant: 0, tint: 'none' } as unknown as EntityView
const shelter = { ...heli, key: 'building:strongpoint', asset: 'building.strongpoint', clip: 'open', clipTime: 0 } as unknown as EntityView
const eye = { at: { x: 60, y: 1.65, z: 20 }, yaw: 0.4 }
const fly = (f: ReturnType<typeof createFlight>, s: number, from = eye) => f([shelter, heli], s, from).find((e) => e.asset === 'vehicle.helicopter')!

// Look round twenty-two (R152: "the way out is heard and seen before any card"; local-7: "the ending came out of
// nowhere"): the helicopter is seen coming from the last pull, not standing on the deck the moment it is pulled.
describe('the helicopter flying in', () => {
  it('comes from far and high the frame the last job is pulled, on one clock through far, near and waiting', () => {
    const f = createFlight()
    f([shelter], 0.1, eye)
    const start = fly(f, 0.1)
    const pad = { x: heli.at.x + HELI_FLIGHT.pad[0], z: heli.at.z + HELI_FLIGHT.pad[1] }
    expect(start.clip).toBe('heliFar')
    expect(Math.hypot(start.at.x - pad.x, start.at.z - pad.z)).toBeCloseTo(HELI_FLIGHT.from)
    expect(start.at.y).toBeCloseTo(heli.at.y + HELI_FLIGHT.up)
    const clips: string[] = [start.clip!]
    let last = start
    for (let t = 0; t < HELI_FLIGHT.seconds + 1; t += 0.5) {
      const now = fly(f, 0.5)
      expect(now.clipTime).toBeCloseTo(last.clipTime + 0.5)
      if (now.clip !== clips.at(-1)) clips.push(now.clip!)
      last = now
    }
    expect(clips).toEqual(['heliFar', 'heliNear', 'heliWait'])
    expect(last.at).toMatchObject({ x: pad.x, y: heli.at.y, z: pad.z })
    expect(last.facing).toBeCloseTo(HELI_FLIGHT.yaw)
  })
  it('waits on the pad when the page opens with it there, and leaves the escape to the view', () => {
    expect(fly(createFlight(), 0.1).clip).toBe('heliWait')
    const f = createFlight()
    f([shelter], 0.1, eye)
    const away = f([shelter, { ...heli, clip: 'takeoff', clipTime: 0 } as EntityView], 0.1, eye)
    expect(away[1]!.clip).toBe('takeoff')
  })
  // Look round twenty-three (stranger local-7: "I never saw or heard a helicopter"; the coordinator: "it crosses the view
  // on its way in, never arrives from behind unseen").
  it('begins inside the frame of the look you had at the last pull, wherever you stood and faced, and crosses it to the pad', () => {
    const pad = { x: heli.at.x + HELI_FLIGHT.pad[0], z: heli.at.z + HELI_FLIGHT.pad[1] }
    // The frame's half width at 4:3 and its half height (NIGHT_PRINT's 52 degrees up and down).
    const [halfWide, halfHigh] = [Math.atan(Math.tan((26 * Math.PI) / 180) * (4 / 3)), (26 * Math.PI) / 180]
    for (const [x, z] of [[60, 20], [101, 49], [130, 90], [100, -30], [20, 50]] as const) {
      for (let yaw = -Math.PI; yaw < Math.PI; yaw += Math.PI / 6) {
        const from = { at: { x, y: 1.65, z }, yaw }
        const f = createFlight()
        f([shelter], 0.1, from)
        // Its bearing off the look, right positive, and its height over the eye's line.
        const off = (e: EntityView) => {
          const [dx, dz] = [e.at.x - x, e.at.z - z]
          return { across: Math.atan2(dx * Math.cos(yaw) - dz * Math.sin(yaw), -dx * Math.sin(yaw) - dz * Math.cos(yaw)), up: Math.atan2(e.at.y - 1.65, Math.hypot(dx, dz)) }
        }
        const start = off(fly(f, 0.1, from))
        expect(Math.abs(start.across)).toBeLessThan(halfWide)
        expect(Math.abs(start.up)).toBeLessThan(halfHigh)
        // On its way in it passes the middle of that look, or ends at a pad that stands in it.
        const sides = new Set<number>([Math.sign(start.across)])
        for (let t = 0; t < HELI_FLIGHT.seconds; t += 1) sides.add(Math.sign(off(fly(f, 1, from)).across))
        const padOff = Math.atan2((pad.x - x) * Math.cos(yaw) - (pad.z - z) * Math.sin(yaw), -(pad.x - x) * Math.sin(yaw) - (pad.z - z) * Math.cos(yaw))
        expect([x, z, yaw.toFixed(2), sides.size > 1 || Math.abs(padOff) < halfWide]).toEqual([x, z, yaw.toFixed(2), true])
      }
    }
  })
  it('lifts off from the pad it waited on, with the heading it landed with', () => {
    const f = createFlight()
    f([shelter], 0.1, eye)
    let waiting = fly(f, 0.1)
    for (let t = 0; t < HELI_FLIGHT.seconds + 1; t += 0.5) waiting = fly(f, 0.5)
    expect(waiting.clip).toBe('heliWait')
    const away = f([shelter, { ...heli, clip: 'takeoff', clipTime: 0 } as EntityView], 0.1, eye)[1]!
    expect(Math.hypot(away.at.x - waiting.at.x, away.at.z - waiting.at.z)).toBeLessThan(1e-9)
    expect(away.facing).toBeCloseTo(waiting.facing)
  })
  it('shows its running lights as far points while it is past the frame\'s far plane from you, red under it and a white strobe', () => {
    const f = createFlight()
    f([shelter], 0.1, eye)
    const far = fly(f, 0.1)
    const lights = heliPoints([far], { x: eye.at.x, y: eye.at.y, z: eye.at.z })
    expect(lights.map((l) => l[3])).toEqual(['heliRed', 'heliWhite'])
    expect(Math.hypot(lights[0]![0] - far.at.x, lights[0]![2] - far.at.z)).toBeLessThan(2)
    expect(heliPoints([far], { x: far.at.x + 5, y: far.at.y, z: far.at.z })).toEqual([])
    expect(heliPoints([heli], { x: eye.at.x, y: eye.at.y, z: eye.at.z })).toEqual([])
  })
})
