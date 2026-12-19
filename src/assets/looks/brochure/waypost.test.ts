import { Box3, Mesh, Vector3 } from 'three'
import { expect, it } from 'vitest'
import { assetSpec } from '../../../contract/asset-names.ts'
import { assetLights, getAsset } from '../../registry.ts'
import { lookStock, tile, worldLights } from './index.ts'

const name = 'prop.waypost'
const { size, clips } = assetSpec(name)

it('retains a silent base pivot by day', () => {
  const a = getAsset(name, size, 0, 'builder')
  expect(a.clips).toEqual(clips)
  for (const clip of clips) {
    a.setPose(clip, .5)
    expect(a.root.visible).toBe(false)
    expect(worldLights(a.root)).toEqual([])
  }
  a.dispose()
})

it('switches the chevrons and one low warm pool together in either seek direction', () => {
  const a = getAsset(name, size, 0, 'breach')
  const post = a.root as Mesh
  expect(a.clips).toEqual(clips)
  expect(post.children).toHaveLength(0)
  expect(post.material).toBe(lookStock('breach').stock)
  expect(post.geometry.userData.casts).toBeUndefined()
  const bounds = new Box3().setFromObject(post, true)
  expect(bounds.min.y).toBeCloseTo(0)
  bounds.getSize(new Vector3()).toArray().forEach((n, i) => expect(n).toBeLessThanOrEqual(size[i]! + .001))
  const paint = post.geometry.getAttribute('paint')
  expect(paint.count / 3).toBeLessThanOrEqual(88)
  post.position.set(2, 0, 4)
  post.rotation.y = Math.PI / 2
  for (const [clip, time] of [['on', .86], ['dead', .02], ['on', 0]] as const) {
    a.setPose(clip, time)
    const lit = clip === 'on'
    expect(post.userData.lights).toEqual(assetLights(name, clip, time))
    expect(worldLights(post)).toEqual(lit ? [[2.52, .41, 4, 1.2, undefined, 'torch']] : [])
    const count = post.geometry.drawRange.count
    let arrows = 0, glass = 0
    for (let i = 0; i < count; i += 3) {
      if (paint.getW(i) === tile.waypost) arrows++
      if (paint.getW(i) === tile.lens) glass++
    }
    expect(arrows).toBe(lit ? 14 : 0)
    expect(glass).toBe(lit ? 2 : 0)
    if (process.env.LOOK_COSTS) console.log(name, clip, count / 3, 'triangles, 1 draw')
  }
  a.dispose()
})
