import * as T from 'three'
import { createNightPrint } from '../../game/scene/print.ts'
import { NIGHT_PRINT } from '../../core/data/look.ts'
import { PLAYER } from '../../core/data/breach.ts'
import { getAsset } from '../../assets/registry.ts'
import { assetSpec, type AssetName } from '../../contract/asset-names.ts'
import type { EntityView } from '../../contract/view.ts'
import {
  fallenPieces,
  lookStock,
  spoorPieces,
  spoorLamp,
  worldLights,
  type Light,
} from '../../assets/looks/brochure/index.ts'

export function night(view: string) {
  const renderer = new T.WebGLRenderer({ preserveDrawingBuffer: true })
  const print = createNightPrint(renderer)
  print.fit(1440, 900)
  document.body.append(renderer.domElement)
  const { fovDegrees, near, far } = NIGHT_PRINT
  const camera = new T.PerspectiveCamera(fovDegrees, 1.6, near, far)
  const stock = lookStock('breach')
  const scene = new T.Scene()
  const lamps: Light[] = []
  scene.add(camera, stock.atmosphere())
  function put(asset: AssetName, x = 0, z = 0, facing = 0, variant = 0, y = 0, clip = '', t = 0) {
    const a = getAsset(asset, assetSpec(asset).size, variant, 'breach')
    a.root.position.set(x, y, z)
    a.root.rotation.y = facing
    a.setPose(clip, t)
    scene.add(a.root)
    lamps.push(...worldLights(a.root))
    return a.root
  }
  const place = (e: EntityView) =>
    put(e.asset, e.at.x, e.at.z, e.facing, e.variant, e.at.y, e.clip ?? '', e.clipTime)
  const ground = { x: 0, y: 0.01, z: 0 }
  put('ground.park')
  if (view === 'night-lamp') {
    const [spoor] = spoorPieces('horn', 'triceratops', ground, 0)
    place(spoor!)
    place(spoorLamp(spoor!))
    for (const s of [-1, 1]) {
      put('fence.wire', s * 7)
      put('plant.areca', s * 6.7, -2.5)
    }
    camera.position.set(-1.54, PLAYER.eyeHeight, 5.02)
    camera.lookAt(0.1, 0.27, 1.89)
  } else {
    const range = view === 'night-dark' ? 20 : Number(view.slice(6))
    for (const z of [-24, 0, 24]) put('ground.path', -1.7, z, 0, 5, 0.01)
    put('prop.bench', 2.72, -0.82, -Math.PI / 2, 1, 0.01)
    put('prop.left', 2.32, -1.41, -0.79, 3, 0.025)
    put('prop.lamp', 3.66, -4, -Math.PI / 2, 0, 0, 'dead')
    put('prop.lamp', -7.1, -12, Math.PI / 2, 0, 0, 'on')
    put('prop.lamp', 3.7, 12, -Math.PI / 2, 0, 0, 'dead')
    for (const z of [-12, -4, 4, 12]) put('fence.wire', 6.84, z, -Math.PI / 2)
    put('plant.areca', 4.84, -9.1)
    put('plant.areca', -6.9, -6.1)
    const member: EntityView = {
      key: 'member:0',
      asset: 'person.detail',
      clip: 'death',
      clipTime: 1.14,
      variant: 12,
      at: ground,
      facing: 0,
      scale: 1,
      length: null,
      tint: 'none',
    }
    place(member)
    fallenPieces(member).forEach(place)
    camera.position.set(0, PLAYER.eyeHeight, range)
    camera.lookAt(0, 0.1, 0)
  }
  stock.setLights({
    ...NIGHT_PRINT.lighting,
    lamps,
    time: 1.14,
    viewport: [print.viewport.x, print.viewport.y],
    interior: false,
  })
  print.render(scene, camera)
  return print.cost
}
