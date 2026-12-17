import * as T from 'three'
import { assetSpec, type AssetName } from '../../contract/asset-names.ts'
import type { AssetDef } from '../../contract/assets.ts'
import { batch } from './forms.ts'
import { disposeTree } from './materials.ts'

/** Rigid geometry is batched in joint space. Each actor keeps its own transforms and lights. */
export function rigidAsset(name: AssetName, lengths: Record<string,number>, sculpt: (root:T.Group)=>void,
  bind?: (root:T.Group)=>(clip:string,t:number)=>void):AssetDef {
  let template:T.Group|undefined, users=0
  const clips=Object.keys(lengths)
  return { name,size:assetSpec(name).size,make() {
    if(!template) {
      template=new T.Group()
      sculpt(template)
      batch(template)
      template.name=name
    }
    const root=template.clone()
    const animate=bind?.(root)
    let disposed=false
    users++
    function setPose(clip:string,t:number) {
      if(animate && Object.hasOwn(lengths,clip)) animate(clip,t)
    }
    if(clips[0]) setPose(clips[0],0)
    return {root,clips,clipLength:c=>Object.hasOwn(lengths,c)?lengths[c]!:0,setPose,dispose() {
      if(disposed) return
      disposed=true
      root.traverse(n=>{ if(n instanceof T.InstancedMesh || n instanceof T.Light) n.dispose() })
      if(--users===0) {
        disposeTree(template!)
        template!.traverse(n=>{ if(n instanceof T.InstancedMesh || n instanceof T.Light) n.dispose() })
        template=undefined
      }
    }}
  }}
}
