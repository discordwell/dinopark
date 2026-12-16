import * as T from 'three'
import type { AssetDef, Size } from '../../contract/assets.ts'
import { animalRig, type AnimalRig } from './animal.ts'
import { disposeTree } from './materials.ts'

type Pose = (bones: T.Bone[], clip: string, fraction: number) => void

/** Keep bind-space meshes for the life of a herd. Each instance owns its bone tree and GPU skinning palette. */
export function specimen(name: string, size: Size, durations: Record<string, number>,
  sculpt: (rig: AnimalRig) => { materials: T.Material[]; pose: Pose }): AssetDef {
  function bake() {
    const rig = animalRig()
    const { materials, pose } = sculpt(rig)
    const skeleton = rig.bind(materials)
    const meshes = rig.root.children.filter(child => child instanceof T.SkinnedMesh)
    const parents = rig.bones.map(bone => rig.bones.indexOf(bone.parent as T.Bone))
    return { rig, skeleton, meshes, parents, pose, live: 0 }
  }
  let shared: ReturnType<typeof bake> | undefined
  const clips = Object.keys(durations)
  return {
    name, size,
    make() {
      const batch = shared ??= bake()
      batch.live++
      const root = new T.Group()
      root.name = name
      const bones = batch.rig.bones.map(b => b.clone(false))
      bones.forEach((b, i) => (bones[batch.parents[i]!] ?? root).add(b))
      const skeleton = new T.Skeleton(bones, batch.skeleton.boneInverses)
      for (const template of batch.meshes) {
        const mesh = new T.SkinnedMesh(template.geometry, template.material)
        mesh.castShadow = mesh.receiveShadow = true
        mesh.frustumCulled = false
        mesh.bind(skeleton, template.bindMatrix)
        root.add(mesh)
      }
      const clipLength = (clip: string) => Object.hasOwn(durations, clip) ? durations[clip]! : 0
      const setPose = (clip: string, t: number) => {
        if (!clipLength(clip)) clip = 'idle'
        const phase = t / durations[clip]!
        const once = clip === 'death' || clip === 'attack'
        batch.pose(bones, clip, once ? T.MathUtils.clamp(phase, 0, 1) : phase - Math.floor(phase))
      }
      setPose('idle', 0)
      let released = false
      return { root, clips, clipLength, setPose, dispose() {
        if (released) return
        released = true
        skeleton.dispose()
        if (--batch.live === 0) {
          disposeTree(batch.rig.root)
          batch.skeleton.dispose()
          shared = undefined
        }
      } }
    },
  }
}
