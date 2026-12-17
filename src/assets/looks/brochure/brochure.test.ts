import { describe, expect, it } from 'vitest'
import { Box3, InstancedMesh, Mesh, Object3D, Vector3 } from 'three'
import type { AssetInstance } from '../../../contract/assets.ts'
import { assetSpec, type AssetName } from '../../../contract/asset-names.ts'
import { getAsset } from '../../registry.ts'
import { batchCopies, brochure, lookStock, shadowPass } from './index.ts'

function cost(root: Object3D) {
  let triangles=0, calls=0
  root.traverseVisible(o=>{
    if (!(o instanceof Mesh)) return
    triangles += o.geometry.attributes.position.count/3*(o instanceof InstancedMesh ? o.count : 1)
    calls++
  })
  return {triangles,calls}
}

function pose(asset: AssetInstance, clip: string, t: number) {
  asset.setPose(clip,t)
  asset.root.updateMatrixWorld()
  const values:number[]=[]
  asset.root.traverse(node=>{
    values.push(...node.matrixWorld.elements, Number(node.visible))
    if(node instanceof InstancedMesh) values.push(...node.instanceMatrix.array)
  })
  return values
}

for(const look of ['builder','breach'] as const) describe(look,()=>{
  const make=(name:AssetName, variant=0)=>getAsset(name,assetSpec(name).size,variant,look)
  it('registers each file with the shared stock and the listed clips, size and pose contract',()=>{
    expect(brochure.length).toBeGreaterThanOrEqual(13)
    for(const def of brochure) {
      const model=make(def.name,-7)
      expect(def.size).toEqual(assetSpec(def.name).size)
      expect(model.clips).toEqual(assetSpec(def.name).clips)
      expect(model.clipLength('unsupported')).toBe(0)
      model.root.traverse(node=>{
        if(node instanceof Mesh) expect(node.material).toBe(lookStock(look).stock)
      })
      for(const clip of model.clips) {
        const length=model.clipLength(clip)
        expect(length).toBeGreaterThan(0)
        const sample=pose(model,clip,length*.36)
        expect(sample.every(Number.isFinite)).toBe(true)
        pose(model,model.clips.at(-1)!,7)
        pose(model,model.clips[0]!,2)
        expect(pose(model,clip,length*.36)).toEqual(sample)
      }
      const box = new Box3().setFromObject(model.root,true)
      const size = box.getSize(new Vector3())
      console.log(def.name, cost(model.root), size.toArray().map(v=>+v.toFixed(2)), box.min.y)
      model.dispose()
    }
  })
  it('keeps a grounded stride and animates the head, jaw and tail in both looks',()=>{
    const animal=make('animal.apex')
    for(const clip of ['walk','roar','attack','idle']) expect(pose(animal,clip,0)).not.toEqual(pose(animal,clip,.46))
    for(let j=0;j<16;j++) {
      pose(animal,'walk',j*animal.clipLength('walk')/16)
      const box=new Box3().setFromObject(animal.root,true)
      expect(box.max.z-box.min.z).toBeGreaterThan(11)
      expect(box.max.z-box.min.z).toBeLessThan(13)
      expect(Math.abs(box.min.y)).toBeLessThan(.06)
    }
    animal.dispose()
  })
  it('draws 100 independently posed guests in six calls and one shared day stencil pass',()=>{
    const copies=Array.from({length:100},(_,i)=>({key:'person.guest',asset:make('person.guest',i)}))
    const crowd=batchCopies(copies)
    copies.forEach(({asset},i)=>pose(asset,'walk',i/30))
    crowd.update()
    expect(cost(crowd.root).calls).toBe(6)
    if(look==='builder'){
      const pass=shadowPass([crowd.root])
      expect(cost(pass.mesh).calls).toBe(1)
      pass.dispose()
    }
    crowd.dispose()
    copies.forEach(({asset})=>asset.dispose())
  })
})
