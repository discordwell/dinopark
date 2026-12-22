import type { MakeHorror } from '../look.ts'
import type { AssetInstance } from '../../../contract/assets.ts'
import { Mesh, type Object3D } from 'three'
import { storm } from './storm.ts'
import { wetSkin } from './hide.ts'
import { hunter } from './hunter.ts'

function seed(key: string) {
  let h = 0
  for (let i=0;i<key.length;i++) h = (Math.imul(31,h)+key.charCodeAt(i))|0
  return 3+3*Math.sin(h*17.12)
}

export const makeA: MakeHorror = stage => {
  const weather = storm(stage)
  const press = { night: true, stock: wetSkin() }
  const animals = new WeakMap<AssetInstance, ReturnType<typeof hunter>>()
  const hits = new Map<string,number>()
  let seconds = 0
  const dress = (obj: Object3D) => {
    if (obj instanceof Mesh && obj.geometry.hasAttribute('paint')) obj.material = press.stock
  }
  return {
    ...weather,
    begin(view, t) {
      seconds=t
      for (const key of view.struck ?? []) hits.set(key,t)
    },
    animal(e, instance) {
      const root = instance.root
      if (e.asset==='animal.velociraptor' || e.asset==='animal.dilophosaurus') {
        let pose = animals.get(instance)
        if (!pose) {
          pose=hunter(root,press,e.asset==='animal.dilophosaurus')
          animals.set(instance,pose)
        }
        pose(e,seconds,seconds-(hits.get(e.key)??-Infinity),seed(e.key))
      }
      root.traverseVisible(dress)
    },
    struck: () => true,
    gazes: () => [],
    dispose() {
      weather.dispose()
      press.stock.dispose()
    },
  }
}
