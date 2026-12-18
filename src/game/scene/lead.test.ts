import { describe, expect, it } from 'vitest'
import type { EntityView, FirstPersonView, MapView } from '../../contract/view.ts'
import { DECK_LAMPS, DOOR_LAMPS } from '../../core/data/look.ts'
import { deckLamps, doorLamps } from './door.ts'
import { deckLampPrint } from './marks.ts'
import { createLead, wayOn } from './lead.ts'

const M = 24
const route = (relayOn: boolean): MapView['route'] => [
  { kind: 'relay', x: 2.5, y: 2.5, via: [], shuns: [], done: relayOn },
  { kind: 'station', x: 6.5, y: 2.5, via: [], shuns: [], done: relayOn },
  { kind: 'goal', x: 9.5, y: 9.5, via: [], shuns: [], done: false },
]
const view = (relayOn: boolean, eye = { x: 2.5 * M, z: 4 * M }, armed = false): FirstPersonView =>
  ({ camera: { at: { ...eye, y: 1.65 } }, hud: { roundsMax: armed ? 24 : 0, map: { route: route(relayOn), markers: [{ kind: relayOn ? 'relayOn' : 'relay', x: 2.5, y: 2.5, label: '1' }] } } }) as unknown as FirstPersonView

describe('R95(c): light leads to the next stop of the man\'s route', () => {
  // R122 (round ten): the station the lead relay wakes has the first rifle; gameplay: "a player who stood at it dark still needs it".
  it('the dead relay first, then the station it woke while you are unarmed, wherever you stand, then the way out', () => {
    const lead = createLead(M)
    expect(lead({ ...view(false), hud: { map: null } } as unknown as FirstPersonView)).toBeNull()
    expect(lead(view(false))).toMatchObject({ kind: 'fault', x: 2.5 * M, z: 2.5 * M })
    expect(lead(view(true))).toMatchObject({ kind: 'staffed', x: 6.5 * M, z: 2.5 * M })
    expect(lead(view(true, { x: 6.5 * M, z: 2.5 * M }))).toMatchObject({ kind: 'staffed', x: 6.5 * M, z: 2.5 * M })
    expect(lead(view(true, { x: 2.5 * M, z: 4 * M }))).toMatchObject({ kind: 'staffed' })
    expect(lead(view(true, { x: 6.5 * M, z: 2.5 * M }, true))).toMatchObject({ kind: 'rescue', x: 9.5 * M, z: 9.5 * M })
  })

  // Found by stranger B through the test door (round nine): after the first relay and the station the
  // diamond "vanishes between switches for minutes". The lead goes on to the nearest relay still dead.
  it('after the station, the nearest relay still dead', () => {
    const lead = createLead(M)
    const v = view(true, { x: 6.5 * M, z: 2.5 * M }, true)
    const more = { ...v, hud: { map: { ...v.hud.map!, markers: [{ kind: 'relay', x: 20.5, y: 2.5, label: '2' }, { kind: 'relay', x: 8.5, y: 4.5, label: '3' }, { kind: 'relayOn', x: 7.5, y: 2.5, label: '1' }] } } } as unknown as FirstPersonView
    expect(lead(more)).toMatchObject({ kind: 'fault', x: 8.5 * M, z: 4.5 * M })
  })

  // R126 (b), stranger F: E at a dead station answered only with a blink, and the lead still pointed on.
  it('a press refused at a dead station turns the lead to the relay that wakes it until that relay is on', () => {
    const lead = createLead(M)
    const v = view(true, { x: 6.5 * M, z: 2.5 * M })
    const markers = (on: boolean) => [{ kind: 'relayOn', x: 2.5, y: 2.5, label: '1' }, { kind: on ? 'relayOn' : 'relay', x: 20.5, y: 2.5, label: '2' }]
    const at = (on: boolean, refused?: FirstPersonView['refused']) => ({ ...v, ...(refused ? { refused } : {}), hud: { ...v.hud, map: { ...v.hud.map!, markers: markers(on) } } }) as unknown as FirstPersonView
    expect(lead(at(false))).toMatchObject({ kind: 'staffed' })
    expect(lead(at(false, { waitingFor: [{ x: 20.5, y: 2.5 }], station: { x: 6.5, y: 2.5 } }))).toMatchObject({ kind: 'fault', x: 20.5 * M, z: 2.5 * M })
    expect(lead(at(false))).toMatchObject({ kind: 'fault', x: 20.5 * M })
    expect(lead(at(true))).toMatchObject({ kind: 'staffed' })
  })
})

// Round ten, found by gameplay's hand play on compact: walking straight at the chevron to the first rifle's
// station they stopped dead in the open for 30 s, as the walk there bends.
describe('the chevron aims along the walk', () => {
  // The walk from the relay at (2.5, 2.5) bends at (2.5, 6.5) and (8.5, 6.5) before the station at (8.5, 9.5).
  const stop = { x: 8.5, y: 9.5, via: [{ x: 2.5, y: 6.5 }, { x: 8.5, y: 6.5 }] }
  it('at the next bend from where you are, then the one after, then the stop', () => {
    expect(wayOn(stop, { x: 2.5 * M, z: 3 * M }, M, { x: 2.5, y: 2.5 })).toEqual({ x: 2.5 * M, z: 6.5 * M })
    expect(wayOn(stop, { x: 2.5 * M, z: 3 * M }, M)).toEqual({ x: 2.5 * M, z: 6.5 * M })
    expect(wayOn(stop, { x: 4 * M, z: 6.5 * M }, M)).toEqual({ x: 8.5 * M, z: 6.5 * M })
    expect(wayOn(stop, { x: 8.4 * M, z: 6.6 * M }, M)).toEqual({ x: 8.5 * M, z: 9.5 * M })
    expect(wayOn({ x: 8.5, y: 9.5, via: [] }, { x: 0, z: 0 }, M)).toEqual({ x: 8.5 * M, z: 9.5 * M })
  })
  it('the lead carries it', () => {
    const lead = createLead(M)
    const v = view(true, { x: 2.5 * M, z: 4 * M })
    const bent = { ...v, hud: { ...v.hud, map: { ...v.hud.map!, route: v.hud.map!.route.map((s) => (s.kind === 'station' ? { ...s, via: [{ x: 2.5, y: 6.5 }] } : s)) } } } as unknown as FirstPersonView
    expect(lead(bent)).toMatchObject({ kind: 'staffed', x: 6.5 * M, toward: { x: 2.5 * M, z: 6.5 * M } })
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
