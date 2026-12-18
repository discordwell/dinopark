import { describe, expect, it } from 'vitest'
import type { EntityView, FirstPersonView, MapView } from '../../contract/view.ts'
import { DOOR_LAMPS, LEAD } from '../../core/data/look.ts'
import { doorLamps } from './door.ts'
import { createLead } from './lead.ts'

const M = 24
const route = (relayOn: boolean): MapView['route'] => [
  { kind: 'relay', x: 2.5, y: 2.5, via: [], shuns: [], done: relayOn },
  { kind: 'station', x: 6.5, y: 2.5, via: [], shuns: [], done: relayOn },
  { kind: 'goal', x: 9.5, y: 9.5, via: [], shuns: [], done: false },
]
const view = (relayOn: boolean, eye = { x: 2.5 * M, z: 4 * M }): FirstPersonView =>
  ({ camera: { at: { ...eye, y: 1.65 } }, hud: { map: { route: route(relayOn), markers: [{ kind: relayOn ? 'relayOn' : 'relay', x: 2.5, y: 2.5, label: '1' }] } } }) as unknown as FirstPersonView

describe('R95(c): light leads to the next stop of the man\'s route', () => {
  it('the dead relay first, then the station it woke until you stand at it, then nothing', () => {
    const lead = createLead(M)
    expect(lead({ ...view(false), hud: { map: null } } as unknown as FirstPersonView)).toBeNull()
    expect(lead(view(false))).toMatchObject({ kind: 'fault', x: 2.5 * M, z: 2.5 * M })
    expect(lead(view(true))).toMatchObject({ kind: 'staffed', x: 6.5 * M, z: 2.5 * M })
    expect(lead(view(true, { x: 6.5 * M + LEAD.reachedMetres, z: 2.5 * M }))).toBeNull()
    // Walking away again, it stays found.
    expect(lead(view(true))).toBeNull()
  })
})

describe('R90, R95: the strongpoint door\'s lamps as marks', () => {
  const door = (variant: number, facing: number, clip = 'closed'): EntityView =>
    ({ key: 'strongpoint', asset: 'building.strongpoint', at: { x: 100, y: 0, z: 200 }, facing, clip, clipTime: 0, scale: 1, length: null, tint: 'none', variant }) as unknown as EntityView
  it('one lens per relay the door needs, red until that relay is on, all white when open, turned with the building', () => {
    const lamps = doorLamps([door(64 * 3 + 0b101, 0)])
    expect(lamps.map((l) => l.on)).toEqual([true, false, true])
    expect(lamps[0]).toMatchObject({ x: 100 + DOOR_LAMPS.lens[0], z: 200 + DOOR_LAMPS.lens[2] })
    expect(lamps[1]!.x - lamps[0]!.x).toBeCloseTo(DOOR_LAMPS.pitch)
    // Facing a quarter turn, the door's +Z points along +X.
    expect(doorLamps([door(64 * 3, Math.PI / 2)])[0]!.x).toBeCloseTo(100 + DOOR_LAMPS.lens[2])
    expect(doorLamps([door(64 * 2, 0, 'open')]).map((l) => l.on)).toEqual([true, true])
    expect(doorLamps([door(1, 0)])).toEqual([])
  })
})
