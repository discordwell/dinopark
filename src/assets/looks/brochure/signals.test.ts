import { expect, it } from 'vitest'
import { assetLights, getAsset } from '../../registry.ts'
import { assetSpec } from '../../../contract/asset-names.ts'
import { worldLights } from './lights.ts'
import { rhythms, signalPrint, type Signal } from './signals.ts'

// The two small lamps of the one night (2026-12-23) are a point as a walk's lamp is, told from it by their place and one by its colour.
const signals = (Object.keys(rhythms) as Signal[]).filter((k) => k !== 'hatch' && k !== 'stairs' && !k.startsWith('by.'))
// R370: the lamps left burning on a road's tall marks.
const lamps = (Object.keys(rhythms) as Signal[]).filter((k) => k.startsWith('by.'))
function print(kind: Signal, metres: number, time = 0) {
  const strokes: number[][] = []
  signalPrint(kind, metres, time, (x, y, width, height, value, red) => {
    if (value > 0) strokes.push([x, y, width, height, value, Number(red)])
  })
  return strokes
}

it('keeps the ten silhouettes distinct at both ranges and through the dim half of a blink', () => {
  for (const d of [40, 120]) for (const t of [0, .84, 1.5]) {
    const shapes = signals.map(k => print(k, d, t).map(row => row.slice(0, 4)))
    expect(new Set(shapes.map(shape => JSON.stringify(shape))).size).toBe(10)
    const fault = print('fault', d, t)
    expect(fault).toHaveLength(22)
    expect(fault.slice(0, 2)).toEqual(print('holding', d, t).slice(0, 2))
    expect(fault.every(row => row[5] === 1)).toBe(true)
    expect(print('shelter', d, t)).toEqual([])
  }
  for (const k of signals) {
    expect(print(k, 121).length > 0).toBe(k === 'rescue')
    expect(print(k, 10).length > 0).toBe(k === 'rescue' || k === 'shelter')
  }
  const east = print('rescue', 870, 1.5), west = print('rescue', 870, 4.5)
  expect(east.length).toBeGreaterThan(19)
  expect(east.slice(-2)).toEqual(west.slice(-2))
  expect(east.at(-3)![0]).toBeGreaterThan(0)
  expect(west.at(-3)![0]).toBeLessThan(0)
})

it('tells the lamps on a road\'s tall marks from each other across the open country, and shows them as far as a lit hut', () => {
  // By its shape, how bright it stands or its beat over some seconds.
  for (const d of [60, 140, 220]) expect(new Set(lamps.map((k) => JSON.stringify([0, 0.9, 1.9, 2.8, 4.1].map((t) => print(k, d, t))))).size).toBe(lamps.length)
  for (const k of lamps) expect([print(k, 240).length > 0, print(k, 260).length]).toEqual([true, 0])
})

it('preserves the one bearing through yaw and seeks and never advertises local spill', () => {
  const cases = [
    ['prop.lamp', 'on', 'walk'], ['prop.lamp', 'dead', undefined],
    // Look, round fourteen: a station without power is dark (stranger J walked into one taking it for live).
    ['station.security', 'empty', undefined], ['station.security', 'staffed', 'staffed'],
    ['building.bunker', 'breached', 'command'], ['building.visitor-center', '', 'visitor'],
    ['building.strongpoint', 'closed', 'rescue'], ['building.strongpoint', 'open', 'rescue'],
    ['marker.relay', 'on', 'live'], ['marker.relay', 'hold', 'holding'], ['marker.relay', 'dead', 'fault'],
    // R227: no fence and no pen's gate carries a red mark; a red lamp on a post is the sensor's alone.
    ['fence.electric', 'on', undefined], ['fence.electric', 'dead', undefined],
    ['fence.broken', '', undefined], ['relay.box', 'on', undefined], ['platform.viewing', '', undefined],
  ] as const
  for (const [name, clip, expected] of cases) {
    const a = getAsset(name, assetSpec(name).size, 0, 'breach')
    a.root.rotation.y = Math.PI / 2
    for (const previous of a.clips.length ? a.clips : ['']) {
      if (previous) a.setPose(previous, 2)
      if (clip) a.setPose(clip, 0)
      expect(a.root.userData.lights).toEqual(assetLights(name, clip || null))
      const tags = worldLights(a.root).map(l => l[4]).filter(Boolean)
      expect(tags, name).toEqual(expected ? [expected] : [])
    }
    a.dispose()
  }
  expect(assetLights('station.security')).toEqual(assetLights('station.security', 'empty'))
  // Look, round fourteen: a station without power gives no light at all (it was the shelter lamp over its door).
  expect(assetLights('station.security', 'empty')).toEqual([])
  expect(assetLights('relay.box', 'dead')).toEqual([])
  expect(assetLights('gate.pen', 'open').filter(l => l[4] === 'fence')).toEqual([])
})

it('grows continuously through both old cutoffs with unchanged end sizes and one clear window gap', () => {
  const lens = (d: number) => print('fault', d)[0]![2]!
  expect(lens(120)).toBe(2)
  expect(lens(40)).toBe(3)
  expect(lens(11.001)).toBeCloseTo(4, 3)
  expect(lens(25) - lens(50)).toBeGreaterThan(.5)
  for (const d of [22, 60]) expect(lens(d - .001)).toBeCloseTo(lens(d + .001), 3)
  for (let d = 12; d < 120; d++) {
    for (const k of ['fault', 'live', 'fence', 'visitor', 'command', 'walk'] as const)
      expect(print(k, d)[0]![2]).toBeGreaterThan(print(k, d + 1)[0]![2]!)
    if (d <= 16) {
      expect(print('staffed', d)).toEqual([])
      continue
    }
    const pane = print('staffed', d)[1]!
    expect(pane[2]).toBeGreaterThan(print('staffed', d+1)[1]![2]!)
    const gap = 2*pane[0]! - pane[2]!
    if (d >= 40) expect(gap).toBeCloseTo(1)
    else expect(gap).toBeGreaterThanOrEqual(1)
    if (d <= 30) expect(Math.floor(2*pane[0]!) - Math.round(pane[2]!)).toBeGreaterThanOrEqual(1)
  }
})
