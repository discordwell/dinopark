import { it, expect } from 'vitest'
import { Box3, PerspectiveCamera, InstancedMesh, Matrix4, Mesh, Object3D, Vector3 } from 'three'
import { assetSpec, type AssetName } from '../../../contract/asset-names.ts'
import { getAsset } from '../../registry.ts'
import { stageSave, saveBeats, saveClearance, saveFlash, windUp, riseSeconds, type SaveClip, type SaveHunter } from './save.ts'

const make = (name: AssetName, i = 0) => getAsset(name, assetSpec(name).size, i, 'breach')

// Three's instanced bounding boxes include the corners of a rotated box.
// Measure the actual toes, crest and barrel, including the hidden side.
function bounds(root: Object3D) {
  const box = new Box3(), m = new Matrix4(), v = new Vector3()
  root.updateWorldMatrix(true, true)
  root.traverseVisible(node => {
    if (!(node instanceof Mesh)) return
    const points = node.geometry.getAttribute('position')
    const count = node instanceof InstancedMesh ? node.count : 1
    for (let i = 0; i < count; i++) {
      if (node instanceof InstancedMesh) {
        node.getMatrixAt(i, m)
        m.premultiply(node.matrixWorld)
      } else m.copy(node.matrixWorld)
      for (let j = 0; j < points.count; j++) box.expandByPoint(v.fromBufferAttribute(points, j).applyMatrix4(m))
    }
  })
  return box
}

const camera = new PerspectiveCamera(52, 1.6, 0.09, 34)
camera.position.y = 1.65
camera.rotation.x = -0.205
camera.updateMatrixWorld(true)
const origin = new Vector3()
const clearance: Record<SaveHunter, Partial<Record<SaveClip, readonly [number, number, number, number]>>> = saveClearance

for (const hunter of Object.keys(clearance) as SaveHunter[]) {
  for (const clip of Object.keys(clearance[hunter]) as SaveClip[]) {
    const { meet, down, leap } = saveBeats[clip]
    const big = hunter === 'animal.apex'
    it(hunter + ' ' + clip + ' diverts before contact, fits the reservation and holds through restore', () => {
      const animal = make(hunter), man = make('person.detail', 12), stain = make('prop.fall')
      const at = (s: number) => stageSave(man, animal, hunter, clip, origin, 0, s, false, stain)
      const skull = animal.root.getObjectByName('skull')!
      const face = man.root.getObjectByName('head')!
      const barrel = man.root.getObjectByName('detail rifle')!
      expect(animal.clipLength(clip)).toBe(man.clipLength(clip))
      expect(man.clipLength(clip)).toBe(down + windUp)
      at(0)
      expect(Math.abs(barrel.localToWorld(new Vector3(0, 0.005, 0.515)).project(camera).x)).toBeGreaterThan(1)
      const jaw = skull.localToWorld(new Vector3(0, 0, big ? 2.4 : 0.48))
      expect(Math.abs(jaw.clone().project(camera).x)).toBeLessThan(0.28)
      expect(jaw.z).toBeLessThan(-0.7)
      const yaw = animal.root.rotation.y
      at(0.14)
      expect(Math.abs(animal.root.rotation.y - yaw)).toBeLessThan(0.02)
      expect(skull.getWorldDirection(new Vector3()).x).toBeLessThan(-0.5)
      at((meet + leap) / 2)
      if (!big) expect(bounds(animal.root).min.y).toBeGreaterThan(0.18)
      at(meet)
      const neck = face.localToWorld(new Vector3(0, -0.13, 0))
      const teeth = skull.localToWorld(big ? new Vector3(0, -0.55, 2) : new Vector3(0, -0.14, 0.36))
      expect(teeth.distanceTo(neck)).toBeLessThan(big ? 0.47 : 0.31)
      expect(stain.root.visible).toBe(false)
      // The tallest radio and the lowest cap still meet the same bite.
      for (let member = 1; member < 6; member++) {
        const other = make('person.detail', 12 + member)
        stageSave(other, animal, hunter, clip, origin, 0, meet)
        const atCollar = other.root.getObjectByName('head')!.localToWorld(new Vector3(0, -0.13, 0))
        expect(teeth.distanceTo(atCollar)).toBeLessThan(big ? 0.47 : 0.32)
        stageSave(other, animal, hunter, clip, origin, 0, down)
        expect(bounds(other.root).max.y).toBeLessThan(0.7)
        other.dispose()
      }
      const area = new Box3()
      for (let i = -20; i <= Math.ceil(down * 40); i++) {
        at(i / 40)
        area.union(bounds(man.root)).union(bounds(animal.root)).union(bounds(stain.root))
      }
      at(down)
      const settled = [bounds(man.root), bounds(animal.root), bounds(stain.root)]
      expect(settled[0]!.max.y).toBeLessThan(0.7)
      expect(bounds(barrel).max.y).toBeLessThan(0.11)
      expect(bounds(skull).min.y).toBeLessThan(0.11)
      expect(stain.root.visible).toBe(true)
      at(-windUp)
      at(500)
      expect([bounds(man.root), bounds(animal.root), bounds(stain.root)]).toEqual(settled)
      if (big) {
        animal.setPose('rise', 0)
        expect(bounds(animal.root)).toEqual(settled[1])
        for (let i = 1; i <= 38; i++) {
          animal.setPose('rise', i * riseSeconds / 38)
          area.union(bounds(animal.root))
        }
        expect(bounds(skull).min.y).toBeGreaterThan(2)
      }
      const [left, right, ahead, behind] = clearance[hunter][clip]!
      expect(area.min.y).toBeGreaterThan(-0.01)
      expect(-area.min.x).toBeLessThan(left)
      expect(area.max.x).toBeLessThan(right)
      expect(-area.min.z).toBeLessThan(ahead)
      expect(area.max.z).toBeLessThan(behind)
      for (const a of [man, animal, stain]) a.dispose()
    })
  }
}

it('mirrors the whole event around the saved heading, fires once and restores the old uniform on seek', () => {
  const mark = new Vector3(16, 0.5, -3)
  const animal = make('animal.velociraptor'), flash = make('fx.muzzle')
  for (let i = 0; i < 6; i++) {
    const man = make('person.detail', 12 + i)
    const gun = man.root.getObjectByName('detail rifle') as Mesh
    const uv = gun.geometry.getAttribute('uv')
    const original = uv.getY(0)
    for (const mirror of [false, true]) {
      const at = (t: number) => stageSave(man, animal, 'animal.velociraptor', 'saveSide', mark, Math.PI / 2, t, mirror)
      at(0)
      expect(uv.getY(0)).toBe(original)
      const lamps = saveFlash(man, flash, true)
      expect(lamps).toHaveLength(1)
      expect((lamps[0]![2] - mark.z) * (mirror ? -1 : 1)).toBeGreaterThan(2)
      expect(saveFlash(man, flash, false)).toHaveLength(0)
      expect(flash.root.visible).toBe(false)
      at(5)
      expect(man.root.position.x).toBeCloseTo(mark.x - 4.38)
      expect(uv.getY(0)).toBe(-2)
      expect(bounds(gun).min.y).toBeCloseTo(mark.y, 1)
      man.setPose('wait', 0)
      expect(uv.getY(0)).toBe(original)
    }
    man.dispose()
  }
  flash.dispose()
  animal.dispose()
})
