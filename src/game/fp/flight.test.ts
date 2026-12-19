import { describe, expect, it } from 'vitest'
import type { EntityView } from '../../contract/view.ts'
import { HELI_FLIGHT } from '../../core/data/look.ts'
import { createFlight } from './flight.ts'

const heli = { key: 'helicopter', asset: 'vehicle.helicopter', at: { x: 100, y: 8.01, z: 50 }, facing: 0, clip: 'idle', clipTime: 3, scale: 1, variant: 0, tint: 'none' } as unknown as EntityView
const shelter = { ...heli, key: 'building:strongpoint', asset: 'building.strongpoint', clip: 'open', clipTime: 0 } as unknown as EntityView
const fly = (f: ReturnType<typeof createFlight>, s: number) => f([shelter, heli], s).find((e) => e.asset === 'vehicle.helicopter')!

// Look round twenty-two (R152: "the way out is heard and seen before any card"; local-7: "the ending came out of
// nowhere"): the helicopter is seen coming from the last pull, not standing on the deck the moment it is pulled.
describe('the helicopter flying in', () => {
  it('comes from far and high the frame the last job is pulled, on one clock through far, near and waiting', () => {
    const f = createFlight()
    f([shelter], 0.1)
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
    f([shelter], 0.1)
    const away = f([shelter, { ...heli, clip: 'takeoff', clipTime: 0 } as EntityView], 0.1)
    expect(away[1]!.clip).toBe('takeoff')
  })
})
