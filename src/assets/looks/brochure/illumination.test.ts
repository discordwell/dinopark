import { expect, it } from 'vitest'
import { PerspectiveCamera, Vector2, Vector3 } from 'three'
import { assetLights } from '../../registry.ts'
import { createNightLight } from '../../../game/scene/night.ts'
import { lampSlots, lookStock, nightDefaults, worldLights } from './index.ts'

it('keeps one live uniform set, patches nested controls and supports the original tuple API', () => {
  const shop = lookStock('breach')
  const { lamps, dp, viewport, time } = shop.lightUniforms
  const model = dp.value
  expect(model).toEqual(nightDefaults)
  expect(lamps).toBe(shop.stock.uniforms.lamps)
  expect(lamps.value).toHaveLength(lampSlots)
  expect(shop.stock.uniforms.dp).toBe(dp)
  const version = shop.stock.version
  shop.setLights({
    ambient: 0, lambert: 0.19, lamp: { reach: 5, wrap: 0 },
    fog: { colour: [0.03, 0.05, 0.05], bank: 0 }, eye: { spread: 12, by: 13 },
    glow: { strength: 0 }, wet: { exponent: 41 }, mist: { strength: 0 }, print: false,
  })
  shop.setLights({ fog: [4, 30], eye: 0, lamps: [[1, 2, 3, -4]] })
  expect(model).toMatchObject({
    ambient: 0, lambert: 0.19, lamp: { ...nightDefaults.lamp, reach: 5, wrap: 0 },
    fog: { colour: [0.03, 0.05, 0.05], bank: 0, near: 4, far: 30 },
    eye: { power: 0, spread: 12, by: 13 }, glow: { strength: 0 },
    wet: { exponent: 41 }, mist: { strength: 0 },
  })
  expect(shop.stock.uniforms.printInk!.value).toBe(false)
  expect(shop.stock.version).toBe(version)
  expect(lamps.value[0]!.toArray()).toEqual([1, 2, 3, -4])
  expect(nightDefaults.eye.power).toBe(0.72)
  shop.setLights({ ...nightDefaults, print: true, lamps: [] })
  expect(model).toEqual(nightDefaults)
  const scene = createNightLight(new Vector2(160, 180), [])
  scene.frame([], [], new Vector3(), 2.7, [[-2, 4, 6, 9]])
  expect(viewport.value.toArray()).toEqual([160, 180])
  expect(time.value).toBe(2.7)
  expect(lamps.value[0]!.toArray()).toEqual([-2, 4, 6, 9])
  scene.frame([], [], new Vector3(), 0)
  expect(lamps.value.every(l => l.w === 0)).toBe(true)
  scene.dispose()
})

it('moves the flare with the eye and gates the violet pool with its wire', () => {
  const camera = new PerspectiveCamera()
  camera.position.set(6, 1.65, 4)
  camera.rotation.y = Math.PI / 2
  const tip = assetLights('fp.flare', 'idle', .5)
  const placed = worldLights(camera, tip)
  const [x, y, z, power,, pool] = placed[0]!
  expect(x).toBeCloseTo(6 + tip[0]![2])
  expect(y).toBeCloseTo(1.65 + tip[0]![1])
  expect(z).toBeCloseTo(4 - tip[0]![0])
  expect(power).toBeLessThan(0)
  expect(pool).toBe('flare')

  const shop = lookStock('breach')
  const { arcOn, falloff, lampCount, tint } = shop.lightUniforms
  const lamps = placed.concat(assetLights('fence.electric', 'on'))
  shop.setLights({ lamps, time: .5 })
  expect(lampCount.value).toBe(2)
  expect(arcOn.value).toBe(1)
  expect(falloff.value[1]!.y).toBeGreaterThan(0)
  expect(tint.value[1]!.z).toBeGreaterThan(tint.value[1]!.x)
  expect(tint.value[0]!.x).toBeGreaterThan(tint.value[0]!.y)
  expect(falloff.value[0]!.x).toBeCloseTo(1 / (7.1 ** 2), 6)
  const peak = falloff.value[0]!.y
  shop.setLights({ time: 0 })
  expect(arcOn.value).toBe(0)
  expect(tint.value[1]!.w).toBe(0)
  expect(falloff.value[1]!.y).toBe(0)
  expect(falloff.value[0]!.y).toBe(peak)
  shop.setLights({ lamps: [[0, 1, 0, 0, undefined, 'flare']] })
  expect(falloff.value[0]!.y).toBe(0)
  expect(tint.value[0]!.w).toBe(0)
  shop.setLights({ ...nightDefaults, print: true, lamps: [] })
})

it('keeps all door lights on the approach and rejects their spill above the solid deck', () => {
  const shop = lookStock('breach')
  const { deckCount, lampCount, deckY } = shop.lightUniforms
  const lamps = assetLights('building.strongpoint', 'open')
  shop.setLights({ lamps })
  expect(lampCount.value).toBe(16)
  expect(deckCount.value).toBe(9)
  expect(deckY.value).toBeCloseTo(7.96)
  shop.setLights({ lamps: assetLights('prop.lamp', 'on') })
  expect(deckCount.value).toBe(1)
  expect(lampCount.value).toBe(1)
  shop.setLights({ ...nightDefaults, print: true, lamps: [] })
})
