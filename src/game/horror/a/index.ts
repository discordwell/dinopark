import { Mesh, type Object3D } from 'three'
import type { AssetInstance } from '../../../contract/assets.ts'
import { assetSpec } from '../../../contract/asset-names.ts'
import { CHOMP } from '../../../core/data/opening.ts'
import type { MakeHorror } from '../look.ts'
import { storm } from './storm.ts'
import { wetSkin } from './hide.ts'
import { bull, seized } from './bull.ts'
import { hunter } from './hunter.ts'

function seed(key: string) {
  let h = 0
  for (let i = 0; i < key.length; i++) h = (Math.imul(31, h) + key.charCodeAt(i)) | 0
  return 3 + 3 * Math.sin(h * 17.12)
}

interface Animal {
  key: string
  phase: number
  hit: number
  pose: ReturnType<typeof bull>
}

export const makeA: MakeHorror = (stage) => {
  const weather = storm(stage)
  const press = { night: true, stock: wetSkin() }
  const animals = new WeakMap<AssetInstance, Animal>()
  let hits: readonly string[] | undefined
  let seconds = 0
  let bite: number | undefined
  let saving: string | undefined

  // The stock swaps the fog silhouettes' materials in and out as they
  // cross its far threshold. Rebind after placement, including on returns.
  const dress = (obj: Object3D) => {
    if (obj instanceof Mesh && obj.geometry.hasAttribute('paint')) obj.material = press.stock
  }
  return {
    ...weather,
    begin(view, t) {
      weather.clear()
      seconds = t
      const kill = view.opening?.bite
      bite = kill ? kill.seconds - CHOMP.biteSeconds : undefined
      hits = view.struck
      saving = view.guardSave?.by ?? view.intercept?.by ?? undefined
    },
    animal(e, instance) {
      const root = instance.root
      const [width, , length] = assetSpec(e.asset).size
      const distance = root.position.distanceTo(stage.camera.position)
      // Compys are assembled into a single batch using their first pose's
      // topology, so their own source meshes must stay visible in the batch.
      if (e.asset !== 'animal.compy') {
        root.visible = distance < 26 + length * e.scale * 0.61
        if (!root.visible) return
      }
      if (e.asset === 'animal.apex' || e.asset === 'animal.velociraptor' || e.asset === 'animal.dilophosaurus') {
        let animal = animals.get(instance)
        if (!animal || animal.key !== e.key) {
          const pose = animal?.pose ?? (e.asset === 'animal.apex' ? bull(root, press) : hunter(root, press, e.asset === 'animal.dilophosaurus'))
          animal = { key: e.key, phase: seed(e.key), hit: -Infinity, pose }
          animals.set(instance, animal)
        }
        if (hits?.includes(e.key)) animal.hit = seconds
        animal.pose(e, seconds, seconds - animal.hit, animal.phase, e.key === 'opening:large' ? bite : undefined, saving === e.key)
      }
      if (e.key === 'opening:small' && e.asset === 'animal.gallimimus' && bite !== undefined) seized(instance, bite)
      root.traverseVisible(dress)
      if (root.position.y < 0.4 && distance < 16 && e.scale > 0) weather.shade(root, width * e.scale, length * e.scale * 0.52)
    },
    struck: () => true,
    gazes: () => [],
    dispose() {
      weather.dispose()
      press.stock.dispose()
    },
  }
}
