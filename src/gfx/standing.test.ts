import { Group, Object3D, Scene, Vector3 } from 'three'
import { describe, expect, it, vi } from 'vitest'
import { StandingGroup } from './standing.ts'

const at = (o: Object3D): readonly number[] => new Vector3().setFromMatrixPosition(o.matrixWorld).toArray()
const set = (): { scene: Scene; zone: Group; stands: StandingGroup; tree: Object3D; leaf: Object3D } => {
  const scene = new Scene(), zone = new Group(), stands = new StandingGroup(), tree = new Object3D(), leaf = new Object3D()
  scene.add(zone); zone.add(stands); stands.add(tree); tree.add(leaf)
  tree.position.set(5, 0, 0); leaf.position.set(0, 2, 0)
  scene.updateMatrixWorld()
  return { scene, zone, stands, tree, leaf }
}

describe('StandingGroup', () => {
  it('works out the place of what stands in it once, and not in the pictures after that', () => {
    const { scene, tree, leaf } = set(), asked = vi.spyOn(tree, 'updateMatrixWorld')
    expect(at(leaf)).toEqual([5, 2, 0])
    for (let i = 0; i < 5; i++) scene.updateMatrixWorld()
    expect(asked).not.toHaveBeenCalled()
  })
  it('takes its things along when the zone it is in comes to stand elsewhere', () => {
    const { scene, zone, leaf } = set()
    zone.position.set(-240, 0, 480)
    scene.updateMatrixWorld()
    expect(at(leaf)).toEqual([-235, 2, 480])
  })
  it('knows a new thing at once, and one that was moved as soon as it is told', () => {
    const { scene, stands, tree, leaf } = set(), bench = new Object3D()
    bench.position.set(1, 0, 1)
    stands.add(bench)
    tree.position.set(9, 0, 0)
    stands.moved()
    scene.updateMatrixWorld()
    expect(at(bench)).toEqual([1, 0, 1])
    expect(at(leaf)).toEqual([9, 2, 0])
  })
  it('puts its things back into the picture after a shadow was cut from them at another corner', () => {
    const { scene, zone, stands, leaf } = set()
    zone.position.set(-240, 0, 0)
    scene.updateMatrixWorld()
    zone.position.set(0, 0, 0)
    stands.updateWorldMatrix(true, true)
    expect(at(leaf)).toEqual([5, 2, 0])
    zone.position.set(-240, 0, 0)
    scene.updateMatrixWorld()
    expect(at(leaf)).toEqual([-235, 2, 0])
  })
})
