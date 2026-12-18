import { describe, expect, it } from 'vitest'
import type { EntityView, FirstPersonView } from '../../contract/view.ts'
import { DECK_LAMPS, DOOR_LAMPS } from '../../core/data/look.ts'
import { deckLamps, doorLamps } from './door.ts'
import { deckLampPrint } from './marks.ts'
import { createLead } from './lead.ts'
import type { LeadPlace } from '../../contract/view.ts'

const M = 24
const place = (kind: LeadPlace['kind'], why: LeadPlace['why'], x: number, y: number, more: Partial<LeadPlace> = {}): LeadPlace => ({ kind, why, at: { x: x * M, z: y * M }, here: false, toward: { x: x * M, z: y * M }, clear: true, ...more })
const view = (leads: readonly LeadPlace[], refused?: FirstPersonView['refused']): FirstPersonView =>
  ({ camera: { at: { x: 2.5 * M, y: 1.65, z: 4 * M } }, ...(refused ? { refused } : {}), hud: { map: { route: [], markers: [], leads } } }) as unknown as FirstPersonView

describe('R95(c), R126 (a): the one lead names the first place the view gives', () => {
  it('nothing before the map; then the first place, by the light it carries, with its way', () => {
    const lead = createLead(M)
    expect(lead({ camera: { at: { x: 0, y: 0, z: 0 } }, hud: { map: null } } as unknown as FirstPersonView)).toBeNull()
    const bend = { x: 2.5 * M, z: 6.5 * M }
    expect(lead(view([place('relay', 'route', 2.5, 2.5, { toward: bend, clear: false }), place('goal', 'route', 9.5, 9.5)]))).toEqual({ x: 2.5 * M, z: 2.5 * M, kind: 'fault', toward: bend, clear: false, here: false })
    expect(lead(view([place('station', 'route', 6.5, 2.5), place('goal', 'route', 9.5, 9.5)]))).toMatchObject({ kind: 'staffed', x: 6.5 * M })
    expect(lead(view([place('goal', 'route', 9.5, 9.5, { here: true })]))).toMatchObject({ kind: 'rescue', here: true })
  })

  it('a relay no errand needs is not led to unasked', () => {
    const lead = createLead(M)
    expect(lead(view([place('relay', 'other', 3.5, 2.5), place('relay', 'errand', 20.5, 2.5), place('goal', 'route', 9.5, 9.5)]))).toMatchObject({ x: 20.5 * M })
  })

  // R126 (b), stranger F: E at a dead station answered only with a blink, and the lead still pointed on.
  it('a press refused at a dead station turns the lead to the relay that wakes it until that relay is on', () => {
    const lead = createLead(M)
    const leads = (on: boolean) => [place('station', 'route', 6.5, 2.5), ...(on ? [] : [place('relay', 'other', 20.5, 2.5)]), place('goal', 'route', 9.5, 9.5)]
    expect(lead(view(leads(false)))).toMatchObject({ kind: 'staffed' })
    expect(lead(view(leads(false), { waitingFor: [{ x: 20.5, y: 2.5 }], station: { x: 6.5, y: 2.5 } }))).toMatchObject({ kind: 'fault', x: 20.5 * M, z: 2.5 * M })
    expect(lead(view(leads(false)))).toMatchObject({ kind: 'fault', x: 20.5 * M })
    expect(lead(view(leads(true)))).toMatchObject({ kind: 'staffed' })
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

describe('round eight: the strongpoint is found from any side', () => {
  // Found by this lane's round-seven play of both seed-2 parks: the strongpoint was a black wall from
  // every side but its door, and a minute went at the double ring in each park.
  const sp = { key: 'strongpoint', asset: 'building.strongpoint', at: { x: 100, y: 0, z: 200 }, facing: 0, clip: 'closed', clipTime: 0, scale: 1, length: null, tint: 'none', variant: 0 } as unknown as EntityView
  it('has deck lamps round its whole edge, high, white (round eleven: red is for what can hurt you) and two pixels from 60 m on every side, gone at its door', () => {
    const lamps = deckLamps([sp])
    expect(lamps).toHaveLength(8)
    for (const side of [[0, -1], [1, 0], [0, 1], [-1, 0]] as const) {
      // Every side has its own three lamps along its edge.
      expect(lamps.filter((l) => (side[0] !== 0 ? Math.sign(l.x - 100) === side[0] : Math.sign(l.z - 200) === side[1]))).toHaveLength(3)
    }
    expect(lamps.every((l) => l.y === DECK_LAMPS.height)).toBe(true)
    const seen = (metres: number) => {
      const strokes: { size: number; value: number; red: boolean }[] = []
      deckLampPrint(metres, (_x, _y, w, _h, value, red) => strokes.push({ size: w, value, red }))
      return strokes
    }
    expect(seen(60)).toEqual([{ size: 2, value: DECK_LAMPS.value, red: false }])
    expect(seen(130)[0]!.size).toBe(1)
    expect(seen(DECK_LAMPS.doorMetres - 1)).toEqual([])
    expect(deckLamps([])).toEqual([])
  })
})
