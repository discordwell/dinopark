import { expect, it } from 'vitest'
import { Vector2, Vector3 } from 'three'
import { createNightLight } from '../../../game/scene/night.ts'
import { lampSlots, lookStock, nightDefaults } from './index.ts'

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
