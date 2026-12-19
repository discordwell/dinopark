import { PerspectiveCamera, Scene, WebGLRenderer } from 'three'
import { assetSpec, type AssetName } from '../../contract/asset-names.ts'
import { getAsset } from '../../assets/registry.ts'
import { lookStock, worldLights, type Light } from '../../assets/looks/brochure/index.ts'
import { NIGHT_PRINT, WAY_LAMPS } from '../../core/data/look.ts'
import { PLAYER } from '../../core/data/breach.ts'
import { createNightPrint } from '../../game/scene/print.ts'
import type { Night } from './views.ts'

// Hold the lens, ground, post centre, vegetation and clock between each
// pair of exposures. Separate frames keep the lantern off the marker.
export function nightPrint(view: Night, control: boolean) {
  const scene = new Scene()
  const renderer = new WebGLRenderer({ antialias: false, stencil: false, preserveDrawingBuffer: true })
  const { near, far, rows, fovDegrees, lighting } = NIGHT_PRINT
  const width = Math.round(rows * 16 / 9)
  const print = createNightPrint(renderer)
  print.fit(width, rows)
  const camera = new PerspectiveCamera(fovDegrees, width / rows, near, far)
  const time = 1.14
  const stock = lookStock('breach')
  const lamps: Light[] = []
  function place(name: AssetName, x: number, z: number, yaw = 0, variant = 0, clip?: string) {
    const a = getAsset(name, assetSpec(name).size, variant, 'breach')
    if (clip) a.setPose(clip, time)
    a.root.position.set(x, 0, z)
    a.root.rotation.y = yaw
    scene.add(a.root)
    lamps.push(...worldLights(a.root))
    return a.root
  }
  const d = { near: 8, middle: 20, far: 30, turn: 8 }[view]
  const x = WAY_LAMPS.aside
  const z = -Math.sqrt(d*d - x*x)
  camera.position.set(0, PLAYER.eyeHeight, 0)
  if (d === 8) camera.rotation.x = 10 * Math.PI / 180
  scene.add(stock.atmosphere())
  place('ground.park', 0, 0)
  place('ground.path', -8, -12).scale.set(1/3, 1, 2)
  for (let i = 0; i < 5; i++) {
    place('fence.wire', 7.8, -4 - i*8, Math.PI/2)
    place('plant.rosette', 5.5 + (i%3)*.8, -3 - i*6, i, i)
    place('plant.areca', -14, -4 - i*7, i, i)
  }
  if (view === 'turn') {
    place('prop.lamp', -2, -16, 0, 202, 'on')
    place('prop.waypost', -4.8, z, Math.PI/2, 0, 'on')
  }
  if (control) place('prop.lamp', x, z, 0, 202, 'on')
  else place('prop.waypost', x, z, view === 'turn' ? Math.PI/2 : 0, 0, 'on')
  stock.setLights({ ...lighting, interior: false, lamps, time, viewport: [width, rows] })
  print.render(scene, camera)
  return renderer.domElement
}
