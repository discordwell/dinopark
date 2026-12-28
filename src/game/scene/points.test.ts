/**
 * The lights the night draws by kind (R57, R79, src/game/scene/marks.ts) and the points it still
 * draws (src/game/scene/points.ts): every fixture's kind reaches the marks, spill reaches none.
 */
import { Texture, Vector2, type ShaderMaterial } from 'three'
import { describe, expect, test } from 'vitest'
import { assetSpec } from '../../contract/asset-names.ts'
import type { EntityView } from '../../contract/view.ts'
import { STATION_ROOM } from '../../core/data/look.ts'
import { tagged } from './marks.ts'
import { createMovingLights, entityLights } from './night.ts'
import { createFarPoints } from './points.ts'

const thing = (key: string, asset: EntityView['asset'], clip: EntityView['clip'], length: number | null = null): EntityView =>
  ({ key, asset, at: { x: 100, y: 0, z: 0 }, facing: 0, clip, clipTime: 0, scale: 1, length, tint: 'none' })
const kinds = (e: EntityView) => entityLights(e).filter(tagged).map((l) => l[4])

// R438 (2026-12-27): from high up the camera's far plane lies farther out; the points read the depth by a fixed one, and every lamp of the land below counted as behind the ground.
test("the far lights read the picture's depth by the planes it was drawn with", () => {
  const clip = { near: { value: 0.1 }, far: { value: 60 } }, points = createFarPoints({ viewport: new Vector2(320, 180), depth: new Texture(), clip }), { uniforms, vertexShader } = points.object.material as ShaderMaterial
  clip.far.value = 160
  expect([uniforms.near!.value, uniforms.far!.value]).toEqual([0.1, 160])
  expect(vertexShader).toMatch(/scene = near \* far/)
  points.dispose()
})

describe('the marks are given every light by its kind', () => {
  test('a lit walk lamp is one walk mark, a dead one none: the walk without power is a gap', () => {
    expect(kinds(thing('lamp:1', 'prop.lamp', 'on'))).toEqual(['walk'])
    expect(kinds(thing('lamp:1', 'prop.lamp', 'dead'))).toEqual([])
  })

  test("a relay's beacon is a fault while dead and a live crossbar once on, at the lens high on its mast", () => {
    expect(kinds(thing('beacon:0', 'marker.relay', 'dead'))).toEqual(['fault'])
    expect(kinds(thing('beacon:0', 'marker.relay', 'on'))).toEqual(['live'])
    expect(entityLights(thing('beacon:0', 'marker.relay', 'dead'))[0]![1]).toBeGreaterThan(9)
  })

  // Round fourteen (stranger J walked into a dead station taking its lit door bar for a live one): a station without power is dark.
  test('a staffed station shows its pair of panes; an empty one no light at all', () => {
    expect(kinds(thing('station:1', 'station.security', 'staffed'))).toContain('staffed')
    expect(kinds(thing('station:1', 'station.security', 'empty'))).toEqual([])
  })

  test('the strongpoint carries the rescue sweep and the torn dome its split arch', () => {
    expect(kinds(thing('strongpoint', 'building.strongpoint', 'closed'))).toContain('rescue')
    expect(kinds(thing('bunker', 'building.bunker', 'breached'))).toContain('command')
  })

  // Regression (round four's replay of the careful park): a closed command center, lit as a working one,
  // was taken for the one the player had left. Shut at night: one dim door bar, no lamp, no arch.
  test('a closed command center is dark at night but for its door bar, as an empty station', () => {
    expect(entityLights(thing('building:closed:1', 'building.bunker', 'closed'))).toHaveLength(1)
    expect(kinds(thing('building:closed:1', 'building.bunker', 'closed'))).toEqual(['shelter'])
  })

  // Regression (R227, the coordinating session's, 2026-12-22; night-step-51's 243.jpg: "The red lamp I took for the Sensor.
  // It is a fence post beside a hut"; night-step-52 the same): of what stands outdoors on posts, only a sensor's mast is
  // lit red. A broken fence, a pen's gate, a live fence and a feeding deck each carried a red lamp, breathing, seen 30 m off.
  test("a red lamp on a post is the sensor's alone: no fence, pen gate or feeding deck carries one", () => {
    const red = (e: EntityView) => entityLights(e).filter((l) => l[3] < 0 || l[4] === 'fence').length
    const width = assetSpec('fence.broken').size[0]
    expect(red(thing('broken:1', 'fence.broken', null, width * 3))).toBe(0)
    for (const clip of ['open', 'closed'] as const) expect(red(thing('gate:1', 'gate.pen', clip)), clip).toBe(0)
    for (const clip of ['on', 'dead'] as const) expect(red(thing('live:1', 'fence.electric', clip)), clip).toBe(0)
    expect(red(thing('deck:1', 'platform.deck', null))).toBe(0)
    expect(red(thing('mast:1', 'marker.relay', 'dead'))).toBe(1)
  })

  // R226 (2026-12-22; night-step-51's 343.jpg): the lamps over its door and in its room go out with its last round, the same station, the same night.
  // R333: a dressing in its box has two lamps of its own, over the door and over the box; with neither there nothing of it is lit.
  test('a station whose rack is taken goes dark, and one with a dressing has its own two lamps', () => {
    const moving = createMovingLights()
    const station = (rounds: number, aid = false) => moving([{ ...thing('station:1', 'station.security', 'staffed'), variant: STATION_ROOM.brass + (aid ? STATION_ROOM.aid : 0) + rounds }])
    expect(station(3)).toHaveLength(3)
    expect(station(0)).toHaveLength(0)
    expect(station(0, true).map((l) => l[5])).toEqual(['cold', 'cold'])
    expect(station(3, true)).toHaveLength(4)
  })

  test('spill with no kind has no mark: the console lights the dome and shows nothing far off', () => {
    expect(entityLights(thing('opening:console', 'bunker.console', 'idle'))).toHaveLength(1)
    expect(kinds(thing('opening:console', 'bunker.console', 'idle'))).toEqual([])
    expect(entityLights(thing('bunker:console', 'bunker.console', 'dead'))).toEqual([])
  })
})
