import { expect, it } from 'vitest'
import { InstancedMesh, Matrix4, Mesh, Vector3 } from 'three'
import { getAsset } from '../../registry.ts'
import { assetSpec } from '../../../contract/asset-names.ts'
import type { AssetInstance } from '../../../contract/assets.ts'
import { bounds } from './measure.ts'
import { setCoat } from './coats.ts'
import { watcherGaze } from './gaze.ts'
import { farAnimal } from './far-animal.ts'

// Compare visible world transforms, including the paired legs. The
// external heading changes by pi as the internal pivot is handed back.
function pose(a: AssetInstance, clip: string, time: number) {
  a.setPose(clip, time)
  a.root.updateMatrixWorld(true)
  const values: number[] = []
  const m = new Matrix4()
  a.root.traverse(o => {
    if (!(o instanceof Mesh)) return
    if (o instanceof InstancedMesh) {
      for (let i = 0; i < o.count; i++) {
        o.getMatrixAt(i, m)
        values.push(...m.premultiply(o.matrixWorld).elements)
      }
    } else values.push(...o.matrixWorld.elements)
    for (const id of ['position', 'normal', 'paint', 'uv'])
      for (const n of o.geometry.getAttribute(id).array) values.push(n)
  })
  return values
}

function same(a: number[], b: number[]) {
  let worst = 0
  for (let i = 0; i < a.length; i++) worst = Math.max(worst, Math.abs(a[i]! - b[i]!))
  expect(worst).toBeLessThan(1e-5)
}

for (const name of ['animal.velociraptor', 'animal.dilophosaurus'] as const) {
  const make = () => getAsset(name, assetSpec(name).size, 0, 'breach')
  it(name + ' plants the turning steps, watches through 15 and hands back the facing exactly once', () => {
    const a = make()
    expect(a.clipLength('giveUp')).toBe(.8)
    const head = a.root.getObjectByName('skull')!
    const legs: InstancedMesh[] = []
    a.root.traverse(o => { if (o instanceof InstancedMesh) legs.push(o) })
    const toe = legs[2]!
    function at(frame: number, side: number) {
      a.setPose('giveUp', frame / 30)
      toe.updateWorldMatrix(true, false)
      const m = new Matrix4()
      toe.getMatrixAt(side > 0 ? 1 : 0, m)
      return new Vector3(0, -.2, .3).applyMatrix4(m.premultiply(toe.matrixWorld))
    }
    for (const side of [-1, 1]) for (const hurt of [-1, 0, 1]) {
      Object.assign(a.root.userData, { packSide: side, woundSide: hurt, packFocus: true })
      a.root.rotation.y = 0
      same(pose(a, 'watch', 0), pose(a, 'giveUp', 0))
      for (let f = 0; f <= 24; f += .5) {
        a.setPose('giveUp', f / 30)
        const dir = head.getWorldDirection(new Vector3())
        if (f <= 15) expect(dir.z).toBeGreaterThan(.94)
        if (f >= 22) expect(dir.z).toBeLessThan(-.88)
        expect(Math.abs(bounds(a.root).min.y)).toBeLessThan(.036)
        expect(a.root.matrix.equals(new Matrix4())).toBe(true)
      }
      for (const [start, s] of [[0, 1], [6, -1], [12, 1]] as const)
        expect(at(start, s).distanceTo(at(start + 5, s))).toBeLessThan(.002)
      const end = pose(a, 'giveUp', .8)
      same(end, pose(a, 'giveUp', 1.7))
      a.root.rotation.y = side * Math.PI
      same(end, pose(a, hurt ? 'limp' : 'walk', 0))
    }
    a.dispose()
  })

  it(name + ' glances back on the continuing independent walk clock', () => {
    const a = make()
    expect(a.clipLength('lookBack')).toBe(1)
    const eye = new Vector3(0, 1.65, -16)
    for (const side of [-1, 1]) for (const hurt of [0, side]) {
      Object.assign(a.root.userData, { packSide: side, woundSide: hurt, walkTime: 1.31 })
      const base = pose(a, hurt ? 'limp' : 'walk', 1.31)
      same(base, pose(a, 'lookBack', 0))
      for (const frame of [8, 13, 19]) {
        a.setPose('lookBack', frame / 30)
        expect(watcherGaze(name, a.root, eye, 0)?.woundSide).toBe(hurt)
      }
      same(base, pose(a, 'lookBack', 1))
      expect(watcherGaze(name, a.root, eye, 0)).toBeNull()
    }
    a.dispose()
  })

  it(name + ' aims through either shoulder without moving the feet or losing a pin behind the body', () => {
    const a = make()
    const skull = a.root.getObjectByName('skull')!
    const breast = skull.parent as Mesh
    const feet: InstancedMesh[] = []
    a.root.traverse(o => { if (o instanceof InstancedMesh) feet.push(o) })
    const toe = feet[2]!
    const eyes = [3, 8, 15].map(d => new Vector3(0, 1.65, -d))
    const data = a.root.userData
    for (const side of [-1, 1]) for (const clip of ['run', 'limpRun', 'limp', 'walk']) {
      data.woundSide = clip.startsWith('limp') ? side : 0
      const t = a.clipLength(clip)
      const straight = pose(a, clip, .22 * t)
      const skin = breast.geometry.getAttribute('position').array.slice()
      for (let i = 0; i < 12; i++) {
        delete data.travelYaw
        a.setPose(clip, i * t / 12)
        const plant = toe.instanceMatrix.array.slice()
        for (const deg of [0, 53, 95, 134, 150, 180]) {
          data.travelYaw = side * Math.PI * deg / 180
          a.setPose(clip, i * t / 12)
          const dir = skull.getWorldDirection(new Vector3())
          expect(Math.atan2(dir.x, dir.z)).toBeCloseTo(side * Math.PI * Math.min(150, deg) / 180, 6)
          if (deg < 150) continue
          for (const eye of eyes) expect(watcherGaze(name, a.root, eye, 0)).not.toBeNull()
          expect(skull.position.x * side).toBeGreaterThan(.2)
          expect(breast.getWorldDirection(new Vector3()).x * side).toBeGreaterThan(.22)
          expect(toe.instanceMatrix.array).toEqual(plant)
          expect(bounds(a.root).min.y).toBeGreaterThan(-.018)
        }
      }
      expect(breast.geometry.getAttribute('position').array.some((n, i) => Math.abs(n - skin[i]!) > .1)).toBe(true)
      delete data.travelYaw
      same(straight, pose(a, clip, .22 * t))
      const fall = pose(a, 'knockdown', .2)
      data.travelYaw = side * 2.6
      a.setPose(clip, .12)
      same(fall, pose(a, 'knockdown', .2))
      delete data.travelYaw
    }
    a.dispose()
  })

  it(name + ' lowers both ends through the entire stride and restores the clean coat', () => {
    const a = make()
    const head = a.root.getObjectByName('skull')!
    const tail = a.root.getObjectByName('tail')!
    const scale = name === 'animal.velociraptor' ? 1 : 1.735
    const clean = pose(a, 'watch', .18)
    for (const side of [-1, 1]) {
      a.root.userData.woundSide = side
      for (const clip of ['watch', 'limp', 'limpRun']) {
        let low = Infinity, high = -Infinity
        for (let i = 0; i < 48; i++) {
          a.setPose(clip, i * a.clipLength(clip) / 48)
          const chin = head.getWorldPosition(new Vector3()).y / scale
          high = Math.max(chin, high)
          low = Math.min(chin, low)
          expect(tail.localToWorld(new Vector3(0, .15, -1)).y / scale).toBeLessThan(.6)
        }
        expect(high).toBeLessThan(.8)
        expect(low).toBeGreaterThan(.3)
        if (clip !== 'watch') expect(high - low).toBeGreaterThan(.32)
      }
    }
    delete a.root.userData.woundSide
    same(clean, pose(a, 'watch', .18))
    a.dispose()
  })
}

it('keeps the far shield and three horns separate on every coat without adding a mesh', () => {
  const name = 'animal.triceratops'
  const a = getAsset(name, assetSpec(name).size, 0, 'breach')
  const m = farAnimal(name)
  const head = a.root.getObjectByName('head') as Mesh
  const uv = head.geometry.getAttribute('uv')
  for (const coat of ['moss', 'rust', 'slate', null] as const) {
    setCoat(a, coat)
    const v = new Set<number>()
    for (let i = 0; i < uv.count; i++) v.add(uv.getY(i))
    expect(v).toEqual(new Set([1, 2, 4]))
    let draws = 0
    a.root.traverseVisible(o => { if (o instanceof Mesh) draws++ })
    expect(draws).toBe(7)
  }
  expect(m.fog).toBe(false)
  expect(m.transparent).toBe(true)
  m.dispose()
  a.dispose()
})
