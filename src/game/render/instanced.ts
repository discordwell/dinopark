/**
 * Still scenery that repeats one asset many times (plants, rails, benches) drawn as instanced
 * meshes: one draw per mesh of the asset per patch of ground, instead of one per copy. Patches are
 * square, so the first-person screen can hide whole patches beyond the fog.
 *
 * Only assets whose shaders place themselves by the instance matrix belong here: plain lit
 * materials and the kit's light fields do; ground tiles (their slab shader reads the model matrix
 * for its cell size) do not.
 */
import { Group, InstancedMesh, Matrix4, Mesh, Quaternion, Vector3, type Object3D } from 'three'
import type { AssetInstance } from '../../contract/assets.ts'
import { assetSpec, type AssetName } from '../../contract/asset-names.ts'
import type { EntityView } from '../../contract/view.ts'

/** Assets drawn instanced when still (no clip). */
export const INSTANCED: ReadonlySet<AssetName> = new Set<AssetName>([
  'plant.sea-almond', 'plant.areca', 'plant.heliconia', 'plant.rosette',
  'fence.light', 'prop.bench', 'prop.crate', 'prop.debris', 'prop.carcass', 'prop.left',
  // home/world-enclosure: every piece of its ground stands still and is repeated.
  'world.rock', 'world.rock.joint', 'world.parapet', 'world.boulder', 'world.hedge', 'world.hedge.joint', 'world.bed', 'world.bamboo', 'world.log', 'world.ground',
  'world.bales', 'world.trace', 'world.meat', 'world.puddle', 'world.sail', 'world.ribs', 'world.lamp.bulb', 'world.stall', 'world.shed', 'world.gate.staff', 'prop.bin', 'prop.sign.exhibit',
  'world.board', 'world.glass', 'world.slip', 'world.bridge', 'world.bridge.deck', 'world.skip', 'world.pallets', 'world.cart', 'world.tank', 'world.barrow', 'world.lamp.yard', 'world.lamp.wall',
])

/** Metres on a side of one patch of instances, unless the caller asks for another size. */
const PATCH = 48

export interface InstancedScenery {
  dispose(): void
}

const up = new Vector3(0, 1, 0)

/** Each copy's matrices: a span with a `length` is laid as whole bays end to end, as the shared clones are. */
function copies(e: EntityView): Matrix4[] {
  const spec = assetSpec(e.asset)
  const base = new Matrix4().compose(new Vector3(e.at.x, e.at.y, e.at.z), new Quaternion().setFromAxisAngle(up, e.facing), new Vector3(e.scale, e.scale, e.scale))
  if (spec.pivot !== 'span' || e.length === null) return [base]
  const bays = Math.max(1, Math.round(e.length / spec.size[0]))
  const bay = e.length / bays
  return Array.from({ length: bays }, (_, i) =>
    base.clone().multiply(new Matrix4().compose(new Vector3((i - (bays - 1) / 2) * bay, 0, 0), new Quaternion(), new Vector3(bay / spec.size[0], 1, 1))),
  )
}

/** Builds the instanced patches of `entities` under `parent`; `template` gives one shared instance per asset and variant. */
export function createInstancedScenery(parent: Object3D, entities: readonly EntityView[], template: (e: EntityView) => AssetInstance, patchMetres = PATCH): InstancedScenery {
  const patches = new Map<string, Group>()
  const byAsset = new Map<string, { e: EntityView; matrices: Matrix4[] }[]>()
  for (const e of entities) {
    const key = `${e.asset}#${e.variant ?? 0}`
    byAsset.set(key, [...(byAsset.get(key) ?? []), { e, matrices: copies(e) }])
  }
  const meshes: InstancedMesh[] = []
  for (const list of byAsset.values()) {
    const first = list[0]!.e
    const root = template(first).root
    root.position.set(0, 0, 0)
    root.rotation.set(0, 0, 0)
    root.scale.set(1, 1, 1)
    root.updateMatrixWorld(true)
    const parts: Mesh[] = []
    root.traverse((node) => {
      if (node instanceof Mesh && node.visible) parts.push(node)
    })
    const byPatch = new Map<string, Matrix4[]>()
    for (const { matrices } of list) {
      for (const matrix of matrices) {
        const key = `${Math.floor(matrix.elements[12]! / patchMetres)},${Math.floor(matrix.elements[14]! / patchMetres)}`
        byPatch.set(key, [...(byPatch.get(key) ?? []), matrix])
      }
    }
    for (const [key, matrices] of byPatch) {
      let patch = patches.get(key)
      if (!patch) {
        patch = new Group()
        patch.name = `patch:${key}`
        patches.set(key, patch)
        parent.add(patch)
      }
      for (const part of parts) {
        const mesh = new InstancedMesh(part.geometry, part.material, matrices.length)
        const local = part.matrixWorld
        matrices.forEach((m, i) => mesh.setMatrixAt(i, m.clone().multiply(local)))
        mesh.instanceMatrix.needsUpdate = true
        mesh.castShadow = part.castShadow
        mesh.receiveShadow = part.receiveShadow
        mesh.computeBoundingBox()
        mesh.computeBoundingSphere()
        mesh.name = `${first.asset}@${key}`
        patch.add(mesh)
        meshes.push(mesh)
      }
    }
  }
  return {
    dispose() {
      // Geometry and materials belong to the templates, which the entity layer releases.
      for (const mesh of meshes) mesh.dispose()
      for (const patch of patches.values()) patch.removeFromParent()
      patches.clear()
    },
  }
}
