// Six separate 320 × 180 exposures. A single lamp, camera and distances
// across the five ground colours and one boundary on the seed-one survey.
import { PerspectiveCamera, Scene, WebGLRenderer } from 'three'
import { assetSpec, type AssetName } from '../../contract/asset-names.ts'
import { getAsset } from '../../assets/registry.ts'
import { groundFields, lookStock, worldLights, type Light } from '../../assets/looks/brochure/index.ts'
import { apron, soil } from '../../assets/looks/brochure/fields.ts'
import { PLAYER } from '../../core/data/breach.ts'
import { NIGHT_PRINT } from '../../core/data/look.ts'
import { createNightPrint } from '../../game/scene/print.ts'
import { morning } from '../land/parks.ts'

export function pools() {
  const { site, frame } = morning()
  const field = groundFields(site.width, site.height, frame.entities)
  const stock = lookStock('breach')
  stock.setGround(field)
  const label = (x: number, z: number) => field.data[4 * (apron + x + (z + apron) * field.width) + 3]
  function spot(kind: number) {
    for (let i = 3; i < 2 * site.width - 3; i++)
      for (let j = 3; j < 2 * site.height - 3; j++) {
        if (kind === 5) {
          if (label(i, j) === soil.shell && label(i + 1, j) === soil.meadow) return { x: i * 12 + 6, z: j * 12 }
        } else if (label(i, j) === kind && label(i, j + 1) === kind && label(i + 1, j) === kind)
          return { x: i * 12, z: j * 12 }
      }
    throw Error('Missing soil ' + kind)
  }
  const gl = new WebGLRenderer({ antialias: false, stencil: true })
  const print = createNightPrint(gl)
  print.fit(320, 180)
  const sheet = document.createElement('canvas')
  sheet.width = 960
  sheet.height = 360
  const pen = sheet.getContext('2d')!
  const { near, far, fovDegrees } = NIGHT_PRINT
  const eye = new PerspectiveCamera(fovDegrees, 16 / 9, near, far)
  const time = 0.5
  for (const k of [soil.meadow, soil.seed, soil.scrub, soil.shell, soil.ochre, 5]) {
    const { x, z } = spot(k)
    const scene = new Scene(),
      lamps: Light[] = []
    const release: (() => void)[] = []
    const put = (name: AssetName, dx: number, dz: number, variant = 0) => {
      const a = getAsset(name, assetSpec(name).size, variant, 'breach')
      if (name === 'prop.lamp') a.setPose('on', time)
      a.root.position.set(x + dx, 0, z + dz)
      scene.add(a.root)
      lamps.push(...worldLights(a.root))
      release.push(() => a.dispose())
    }
    put('ground.park', 0, 0)
    put('prop.lamp', -0.8, 0.2)
    put('plant.sea-almond', -3, -2, (k + 3) % 6)
    put('plant.areca', 4.5, -5, k % 3)
    put('plant.meadow', 1, -1, k)
    put('plant.heliconia', 2.8, 0.55, k)
    put('plant.rosette', -2.25, 1.3, k % 4)
    eye.position.set(x, PLAYER.eyeHeight, z + 6.5)
    eye.lookAt(x, 1.36, z)
    scene.add(stock.atmosphere())
    stock.setLights({ lamps, time, viewport: [320, 180], print: true, interior: false })
    print.render(scene, eye)
    pen.drawImage(gl.domElement, (k % 3) * 320, Math.floor(k / 3) * 180)
    for (const drop of release) drop()
  }
  print.dispose()
  gl.dispose()
  document.body.append(sheet)
  window.__viewerReady = true
}
