import { Box3, Mesh, Vector3 } from 'three'
import { expect, it } from 'vitest'
import { assetSpec } from '../../../contract/asset-names.ts'
import { ROSTER } from '../../../core/data/risk.ts'
import { getAsset } from '../../registry.ts'
import { lookStock, memorialBoard, memorialPieces, memorialSign, spaceSigns, worldLights } from './index.ts'
import { readMemorial } from './memorial.ts'

it('seats the detail in report order and keeps long surnames intact', () => {
  function permutations(prefix: string[]) {
    if (prefix.length) {
      const v = memorialSign(prefix)
      expect(Number.isSafeInteger(v)).toBe(true)
      expect(readMemorial(v)).toEqual(prefix.map(n => n.toUpperCase()))
    }
    if (prefix.length < 4)
      for (const n of ROSTER) if (!prefix.includes(n)) permutations([...prefix, n])
  }
  permutations([])
  const line = ['Évelyn', 'Lindqvist', 'Ruiz', 'O’Neil']
  const v = memorialSign(line)
  expect(readMemorial(v)).toEqual(['EVELYN', 'LINDQVIST', 'RUIZ', "O'NEIL"])
  expect(memorialSign(line.slice().reverse())).not.toBe(v)
  expect(memorialSign([...line])).toBe(v)
})

it('puts a live board on the mast and extends just the foot in a crowd', () => {
  const names = ['Dana', 'Marsh', 'Abara', 'Reyes']
  const flag = memorialPieces({
    key: 'station', asset: 'station.security', scale: 1.7, length: null,
    at: { x: 50, y: 0, z: 52 }, facing: Math.PI, clip: null, clipTime: 0, tint: 'none',
  }, names).at(-1)!
  const e = memorialBoard(flag, names)
  expect(e).toMatchObject({
    asset: 'prop.sign.memorial', scale: 1, clip: 'idle', variant: memorialSign(names),
    at: { ...flag.at, y: flag.at.y + 37 },
  })
  const plaque = getAsset(e.asset, assetSpec(e.asset).size, e.variant)
  const gate = getAsset('prop.sign.gate', assetSpec('prop.sign.gate').size)
  gate.root.position.set(4, 0, 4)
  const p = (plaque.root as Mesh).geometry.getAttribute('position')
  const before = p.array.slice()
  spaceSigns([gate.root, plaque.root], 273, 800)
  expect(p.getY(0)).toBeLessThan(0)
  spaceSigns([plaque.root], 273, 800)
  expect(p.array.every((v, i) => v === before[i])).toBe(true)
  plaque.dispose()
  gate.dispose()
})

for (const look of ['builder', 'breach'] as const)
  it('uses one unshadowed stock cut by ' + look, () => {
    const size = assetSpec('prop.sign.memorial').size
    let max = 0
    for (const n of ROSTER) for (const count of [1, 2, 3, 4]) {
      const sign = getAsset('prop.sign.memorial', size, memorialSign(Array(count).fill(n)), look)
      const mesh = sign.root as Mesh
      expect(mesh.material).toBe(lookStock(look).stock)
      expect(mesh.children).toHaveLength(0)
      expect(worldLights(mesh)).toEqual([])
      expect(mesh.geometry.userData.casts).toBeUndefined()
      max = Math.max(max, mesh.geometry.getAttribute('position').count / 3)
      const lengths = new Box3().setFromObject(mesh, true).getSize(new Vector3()).toArray()
      lengths.forEach((d, i) => expect(d).toBeLessThanOrEqual(size[i]! + 0.001))
      sign.dispose()
    }
    if (process.env.LOOK_COSTS) console.log('prop.sign.memorial', look, max)
    expect(max).toBeLessThanOrEqual(478)
  })
