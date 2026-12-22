import { assetSpec } from '../../../contract/asset-names.ts'
import type { MakeHorror } from '../look.ts'
import type { AssetInstance } from '../../../contract/assets.ts'
import { Mesh, type Object3D } from 'three'
import { storm } from './storm.ts'
import { wetSkin } from './hide.ts'
import { CHOMP } from '../../../core/data/opening.ts'
import { bull, seized } from './bull.ts'
import { hunter } from './hunter.ts'

function seed(key: string) {
  let h = 0
  for (let i=0;i<key.length;i++) h = (Math.imul(31,h)+key.charCodeAt(i))|0
  return 3+3*Math.sin(h*17.12)
}

export const makeA: MakeHorror = stage => {
  const weather = storm(stage)
  const press = { night: true, stock: wetSkin() }
  const animals = new WeakMap<AssetInstance, ReturnType<typeof bull>>()
  const hits = new Map<string,number>()
  let seconds = 0
  let bite: number | undefined
  const dress = (obj: Object3D) => {
    if (obj instanceof Mesh && obj.geometry.hasAttribute('paint')) obj.material = press.stock
  }
  return {
    ...weather,
    begin(view, t) {
      weather.clear()
      seconds=t
      const kill=view.opening?.bite
      bite=kill ? kill.seconds-CHOMP.biteSeconds : undefined
      for (const key of view.struck ?? []) hits.set(key,t)
    },
    animal(e, instance) {
      const root = instance.root
      if (e.asset==='animal.apex' || e.asset==='animal.velociraptor' || e.asset==='animal.dilophosaurus') {
        let pose = animals.get(instance)
        if (!pose) {
          pose=e.asset==='animal.apex' ? bull(root,press) : hunter(root,press,e.asset==='animal.dilophosaurus')
          animals.set(instance,pose)
        }
        pose(e,seconds,seconds-(hits.get(e.key)??-Infinity),seed(e.key),e.key==='opening:large'?bite:undefined)
      }
      if(e.key==='opening:small' && e.asset==='animal.gallimimus' && bite!==undefined) seized(instance,bite)
      root.traverseVisible(dress)
      const [width,,length] = assetSpec(e.asset).size
      if (root.position.y < .4 && root.position.distanceTo(stage.camera.position)<16 && e.scale>0)
        weather.shade(root,width*e.scale,length*e.scale*.52)
    },
    struck: () => true,
    gazes: () => [],
    dispose() {
      weather.dispose()
      press.stock.dispose()
    },
  }
}
