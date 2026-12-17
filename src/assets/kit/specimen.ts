import * as T from 'three'
import type { AssetDef, Size } from '../../contract/assets.ts'
import type { AssetName } from '../../contract/asset-names.ts'
import { animalRig, type AnimalRig, type Weight } from './animal.ts'
import { disposeTree } from './materials.ts'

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

/** A shared bind mesh, with private bones and bone texture for every animal. */
export function specimen(
  name: AssetName,
  size: Size,
  lengths: Record<string, number>,
  sculpt: (rig: AnimalRig) => { pose: Pose; materials: T.Material[] },
): AssetDef {
  function build() {
    const rig = animalRig()
    const { pose, materials } = sculpt(rig)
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
        const once = clip === 'attack' || clip === 'death' || clip === 'leap'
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

/** A recoverable collapse carries weight on one knee. Curl the neck across
 * the chest and the tail the other way so the silhouette reads on the map. */
export function stunnedPose(bones: T.Bone[], hip: number, chest: number, neck: number,
  head: number, jaw: number, tails: readonly number[], u: number,
  hipHeight: number, neckPitch: number, tailPitch: number, longNeck?: number) {
  const breath=Math.sin(tau*u), pelvis=bones[hip]!
  pelvis.position.y=hipHeight*(1+.016*breath)
  pelvis.position.x=-.16*hipHeight
  pelvis.rotation.set(.08,.14,.48+.018*breath)
  bones[chest]!.rotation.x=.14+.024*breath
  bones[neck]!.rotation.set(neckPitch+.021*breath,.56,.08)
  if(longNeck!==undefined) bones[longNeck]!.rotation.set(.30,.27,.12)
  bones[head]!.rotation.set(.19+.033*breath,.32,-.65)
  bones[jaw]!.rotation.x=.035+.012*breath
  tails.forEach((id,i)=>{
    bones[id]!.rotation.set(i===0 ? tailPitch : .06,(i===0 ? .12 : .27)+.015*breath,0)
  })
}
