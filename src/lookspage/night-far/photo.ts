import * as T from 'three'
import { getAsset } from '../../assets/registry.ts'
import { lookStock, socketVariant, worldLights, type JobShape, type Light } from '../../assets/looks/brochure/index.ts'
import { assetSpec, type AssetName } from '../../contract/asset-names.ts'
import { PLAYER } from '../../core/data/breach.ts'
import { NIGHT_PRINT as P } from '../../core/data/look.ts'
import { farShapes } from '../../game/fp/actors.ts'
import { createNightPrint } from '../../game/scene/print.ts'

const renderer = new T.WebGLRenderer({ preserveDrawingBuffer: true })
renderer.info.autoReset = false
const print = createNightPrint(renderer)
print.fit(1280, 800)
const stock = lookStock('breach')
const plate = document.createElement('canvas')
plate.width = 1280
plate.height = 800
const ctx = plate.getContext('2d')!
ctx.imageSmoothingEnabled = false
const time = .5

export function photograph(key: string) {
  const [subject, state, range, study] = key.split('-')
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(P.fovDegrees, 1.6, P.near, study ? 68 : P.far)
  camera.position.y = PLAYER.eyeHeight
  scene.add(camera, stock.atmosphere())
  const owned: { dispose(): void }[] = []
  const lamps: Light[] = []
  function put(name: AssetName, x = 0, z = 0, clip = '', variant = 0, yaw = 0, scale = 1, y = 0) {
    const a = getAsset(name, assetSpec(name).size, variant, 'breach')
    const o = a.root
    o.position.set(x, y, z)
    o.rotation.y = yaw
    o.scale.setScalar(scale)
    if (clip) a.setPose(clip, time)
    if (name.startsWith('fp.')) camera.add(o)
    else scene.add(o)
    lamps.push(...worldLights(o))
    owned.push(a)
    return a
  }
  put('ground.park')
  function station(x: number, z: number, yaw = 0, n = 8) {
    put('station.security', x, z, 'staffed', 100 + n, yaw)
    if (Math.hypot(x, z) < 51) put('ground.path', x, z, '', 0, 0, 1, .02)
  }
  function shelter(x: number, z: number, n = 0, yaw = 0) {
    const jobs: JobShape[] = ['station', 'diplodocus', 'lab', 'stegosaurus']
    const v = socketVariant(jobs.map((s, i) => i < n ? s : null))
    put('building.strongpoint', x, z, n === 4 ? 'open' : 'closed', v, yaw)
    if (Math.hypot(x, z) < 51) put('ground.path', x, z + 12, '', 5, 0, 1, .02)
  }
  if (subject === 'door') {
    shelter(-2.55, -15.6, Number(state))
    camera.lookAt(-.46, 2.22, -5.6)
  } else if (subject === 'heliconia' || subject === 'rosette') {
    // Same radius for both roots. Include the real actor silhouette past 24 m.
    const x = subject === 'heliconia' ? 3.6 : -3.1
    const z = -Math.sqrt(Number(range) ** 2 - x ** 2)
    const a = put('animal.velociraptor', x, z, 'idle', 0, -Math.sign(x) * 1.32)
    const o = a.root
    farShapes().place({
      key: 'hunter', asset: 'animal.velociraptor', clip: 'idle', at: o.position,
      facing: o.rotation.y, tint: 'none', scale: 1, length: null, clipTime: time,
    }, a, camera.position)
    put(`plant.${subject}`, -x, z, '', subject === 'rosette' ? 0 : 4, .41, 1.1)
    for (const u of [-x, x]) lamps.push([u - 1.1, 2.7, z + 1.4, state === 'red' ? -8 : 8])
    camera.lookAt(0, .88, z)
  } else {
    put('fp.hands', 0, 0, 'idle')
    put('fp.rifle', 0, 0, 'idle')
    if (subject === 'wide') {
      // One field. Place all eleven stations on separate sight lines,
      // with spent racks, rear windows and the entrance between them.
      for (const [i, [u, d]] of ([
        [-.665, 134], [-.532, 204], [-.42, 85], [-.31, 191], [-.21, 122], [-.116, 231],
        [.15, 182], [.234, 92], [.326, 215], [.5, 38], [.69, 157],
      ] as const).entries()) station(u * d, -d, i % 4 === 0 ? Math.PI : 0, i % 3 * 6)
      shelter(2, -105, 2)
      put('plant.areca', -10, -16)
      put('plant.heliconia', -8, -14, '', 4)
      put('plant.rosette', 4, -8)
      camera.lookAt(0, 1, -13)
    } else if (subject === 'pair' || subject === 'rear') {
      const z = -Math.sqrt(100 ** 2 - 17 ** 2)
      station(-17, z, subject === 'rear' ? 2.54 : 0)
      shelter(17, z, 2, subject === 'rear' ? 2.52 : 0)
      camera.lookAt(0, 1.1, -14)
    } else {
      const d = Number(state)
      if (subject === 'shelter') shelter(0, -d)
      else station(0, -d, range ? Number(range) : -.22)
      put('plant.areca', 6.7, -15)
      put('plant.heliconia', -5.3, -11, '', 4)
      put('plant.rosette', -3.6, -8)
      const aim = subject === 'shelter' && d < 30 ? 4.35 : d < 10 ? 3.94 : 1.15
      camera.lookAt(0, aim, -14)
    }
  }
  const dist = ([x, , z]: Light) => x*x + z*z
  lamps.sort((a, b) => dist(a) - dist(b))
  stock.setLights({ ...P.lighting, lamps: lamps.slice(0, 16), fog: study ? [20, 68] : [10, 34],
    time, viewport: [print.viewport.x, print.viewport.y] })
  renderer.info.reset()
  print.render(scene, camera)
  const { triangles, calls } = renderer.info.render
  ctx.drawImage(renderer.domElement, 0, 0, plate.width, plate.height)
  for (const a of owned) a.dispose()
  return { data: plate.toDataURL(), triangles, calls }
}

declare global {
  interface Window { nightFar: typeof photograph }
}
