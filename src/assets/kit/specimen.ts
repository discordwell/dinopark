import * as T from 'three'
import type { AssetDef, Size } from '../../contract/assets.ts'
import { animalRig, type AnimalRig, type Weight } from './animal.ts'
import { disposeTree } from './materials.ts'
import { pebble } from './hide.ts'

export const smooth = (v: number) => T.MathUtils.smoothstep(v, 0, 1)
export const tau = Math.PI * 2
export type Pose = (bones: T.Bone[], clip: string, u: number) => void

/** Skin weights along the bind-space spine from tail tip to bill. */
export function vertebrae(stops: [number, number][]): Weight {
  return (p) => {
    for (let i = 1; i < stops.length; i++) {
      const [z, b] = stops[i]!,
        [last, a] = stops[i - 1]!
      if (p.z <= z) return [a, b, smooth((p.z - last) / (z - last))]
    }
    const end = stops.at(-1)![1]
    return [end, end, 0]
  }
}

function specimenMaterials(gloss: boolean) {
  const scales = pebble()
  const materials = [
    new T.MeshStandardMaterial({
      vertexColors: true,
      map: scales,
      bumpMap: scales,
      bumpScale: 0.018,
      roughness: 0.66,
    }),
  ]
  if (gloss) materials.push(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.36 }))
  return materials
}

/** A shared bind mesh, with private bones and bone texture for every animal. */
export function specimen(
  name: string,
  size: Size,
  lengths: Record<string, number>,
  sculpt: (rig: AnimalRig) => Pose | { pose: Pose; materials: T.Material[] },
  gloss = false,
): AssetDef {
  function build() {
    const rig = animalRig()
    const result = sculpt(rig)
    const pose = typeof result === 'function' ? result : result.pose
    const materials = typeof result === 'function' ? specimenMaterials(gloss) : result.materials
    const skeleton = rig.bind(materials)
    const parents = rig.bones.map((b) => rig.bones.indexOf(b.parent as T.Bone))
    const meshes = rig.root.children.filter((o): o is T.SkinnedMesh => o instanceof T.SkinnedMesh)
    return { rig, skeleton, parents, meshes, pose }
  }
  let template: ReturnType<typeof build> | undefined
  let live = 0
  const clips = Object.keys(lengths)
  return {
    name,
    size,
    make() {
      const source = (template ??= build())
      const root = new T.Group()
      root.name = name
      const bones = source.rig.bones.map((b) => b.clone(false))
      bones.forEach((b, i) => (bones[source.parents[i]!] ?? root).add(b))
      const skeleton = new T.Skeleton(bones, source.skeleton.boneInverses)
      for (const mesh of source.meshes) {
        const copy = mesh.clone(false)
        copy.bind(skeleton, mesh.bindMatrix)
        root.add(copy)
      }
      function setPose(clip: string, t: number) {
        if (!Object.hasOwn(lengths, clip)) clip = 'idle'
        const time = t / lengths[clip]!
        const once = clip === 'attack' || clip === 'death'
        source.pose(bones, clip, once ? T.MathUtils.clamp(time, 0, 1) : T.MathUtils.euclideanModulo(time, 1))
      }
      live++
      let disposed = false
      setPose('idle', 0)
      return {
        root,
        clips,
        clipLength: (clip) => (Object.hasOwn(lengths, clip) ? lengths[clip]! : 0),
        setPose,
        dispose() {
          if (disposed) return
          disposed = true
          skeleton.dispose()
          if (--live === 0) {
            source.skeleton.dispose()
            disposeTree(source.rig.root)
            template = undefined
          }
        },
      }
    },
  }
}
