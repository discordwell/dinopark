import { expect, it } from 'vitest'
import { Box3, Group, InstancedMesh, Object3D, Vector3 } from 'three'
import { getAsset } from '../../registry.ts'
import { assetSpec, type AssetName } from '../../../contract/asset-names.ts'
import { bounds } from './measure.ts'
import { stageSave, saveBeats, saveClearance, type SaveClip, type SaveHunter } from './save.ts'

const make = (name: AssetName, i = 0) => getAsset(name, assetSpec(name).size, i, 'breach')
function pose(...roots: Object3D[]) {
  const values: number[] = []
  for (const root of roots) {
    root.updateMatrixWorld()
    root.traverse(node => {
      values.push(...node.matrixWorld.elements, Number(node.visible))
      if (node instanceof InstancedMesh) values.push(...node.instanceMatrix.array)
    })
  }
  return values.map(v => Math.round(v * 1e9) || 0)
}

const clearance: Record<SaveHunter, Partial<Record<SaveClip, readonly number[]>>> = saveClearance
for (const hunter of Object.keys(clearance) as SaveHunter[]) {
  for (const clip of Object.keys(clearance[hunter]) as SaveClip[]) {
    const loop = clip.replace('save', 'struggle')
    it(hunter + ' ' + loop + ' keeps both marks and the bite, including on early release', () => {
      const animal = make(hunter), man = make('person.detail', 12)
      const { meet } = saveBeats[clip]
      const big = hunter === 'animal.apex'
      const pair = [man, animal]
      const roots = pair.map(a => a.root)
      const neck = man.root.getObjectByName('head')!, skull = animal.root.getObjectByName('skull')!
      const at = (t: number) => stageSave(man, animal, hunter, clip, new Vector3(), 0, meet + t)
      at(0)
      const first = pose(...roots)
      const marks = poseRoots()
      function poseRoots() { return roots.flatMap(r => r.matrix.toArray()) }
      const box = new Box3()
      let gap = 0, low = Infinity, high = -Infinity
      for (let i = 0; i <= 36; i++) {
        for (const a of pair) {
          expect(a.clipLength(loop)).toBe(1.2)
          a.setPose(loop, i / 30)
          box.union(bounds(a.root))
        }
        expect(poseRoots()).toEqual(marks)
        if (!i || i === 36) expect(pose(...roots)).toEqual(first)
        const collar = neck.localToWorld(new Vector3(0, -.13, 0))
        const teeth = skull.localToWorld(big ? new Vector3(0, -.55, 2) : new Vector3(0, -.14, .36))
        gap = Math.max(gap, collar.distanceTo(teeth))
        low = Math.min(low, collar.y)
        high = Math.max(high, collar.y)
        if (i === 10) {
          const phase = pose(...roots)
          for (const r of roots) r.userData.struggleSeconds = i / 30
          at(0)
          expect(pose(...roots)).toEqual(phase)
          at(.16)
          const out = pose(...roots)
          for (const r of roots) delete r.userData.struggleSeconds
          at(.16)
          expect(pose(...roots)).toEqual(out)
          at(0)
        }
      }
      expect(gap).toBeLessThan(big ? .47 : .32)
      expect(high - low).toBeGreaterThan(.2)
      const [left, right, ahead, behind] = clearance[hunter][clip]!
      expect(box.min.y).toBeGreaterThan(-.01)
      expect(box.max.y).toBeLessThan(big ? 6.4 : hunter === 'animal.velociraptor' ? 2.1 : 3)
      expect(-box.min.x).toBeLessThan(left!)
      expect(box.max.x).toBeLessThan(right!)
      expect(-box.min.z).toBeLessThan(ahead!)
      expect(box.max.z).toBeLessThan(behind!)
      for (const a of pair) a.dispose()
    })
  }
}

it('brings both bare hands into the exact first frame under the counter', () => {
  const hands = make('fp.hands', 4)
  new Group().add(hands.root)
  expect(hands.clipLength('approach')).toBe(2)
  hands.setPose('takePistol', 0)
  const end = pose(hands.root)
  hands.setPose('approach', .12)
  const left = pose(hands.root)
  hands.setPose('approach', .59)
  expect(pose(hands.root)).not.toEqual(left)
  hands.setPose('approach', 2)
  expect(pose(hands.root)).toEqual(end)
  hands.dispose()
})
