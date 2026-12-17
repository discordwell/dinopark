import * as T from 'three'
import { getAsset } from '../../assets/registry.ts'
import {
  batchCopies, guestOutfits, guestScale, leftPieces, lookStock, shadowPass, walkPieces,
  worldLights, type Light,
} from '../../assets/looks/brochure/index.ts'
import { assetSpec, type AssetName } from '../../contract/asset-names.ts'
import type { AssetInstance } from '../../contract/assets.ts'
import type { Vec3 } from '../../contract/view.ts'
import { PLAYER } from '../../core/data/breach.ts'
import { NIGHT_PRINT } from '../../core/data/look.ts'
import { PLAN_LOOK } from '../../core/data/planLook.ts'
import { applyIso, createIsoCamera, halfHeight } from '../../gfx/rigs/iso.ts'
import { createNightPrint } from '../../game/scene/print.ts'
import { marks } from '../night/signs.ts'
import { views } from './views.ts'
import { measure } from './measure.ts'

const params = new URLSearchParams(location.search)
const view = views.find(v => v === params.get('view')) ?? 'middle'
const original = params.has('original') // capture with the old registry
const samples = view.startsWith('stand-') || view.startsWith('table-')
const night = view === 'night' || view === 'late' || view.endsWith('-night')
const look = night ? 'breach' : 'builder'
const time = Number(params.get('t') ?? 1.14)
const step = view === 'near' ? 4 : view === 'middle' ? 7 : view === 'widest' ? 8 : 0
const height = halfHeight(step)
const grow = Math.min(PLAN_LOOK.guestScale, Math.max(1, height / PLAN_LOOK.guestLifeSizeBelow))
const count = original ? 4 : guestOutfits
const scene = new T.Scene()
const still: { key: string, asset: AssetInstance }[] = []
const lamps: Light[] = []
const { PI } = Math
const width = 1440, rows = 900

function put(name: AssetName, x: number, z: number, yaw = 0, variant = 0, clip = '', y = 0, phase = 0, scale = 1) {
  const asset = getAsset(name, assetSpec(name).size, variant, look)
  asset.root.position.set(x, y, z)
  asset.root.rotation.y = yaw
  asset.root.scale.setScalar(scale)
  if (clip) asset.setPose(clip, time + phase)
  lamps.push(...worldLights(asset.root))
  if (name === 'person.guest') still.push({ key: name, asset })
  else if (name.startsWith('animal.')) scene.add(asset.root)
  else still.push({ key: [name, variant, clip].join('/'), asset })
  return asset.root
}

const centres = [-72, 0, 72]
const lights = [-96, -36, 0, 46, 84]
const path = [{ x: -108, y: .021, z: 0 }, { x: 108, y: .021, z: 0 }]

// Include the approaches, both sizes of station and both sizes of platform.
const reserved = [
  ...centres.flatMap(x => [[x - 12, -7, 5], [x + 12, -8, 11]] as const),
  [32, 13, 12] as const, [-52, 5, 1.4] as const, ...lights.map(x => [x, 7, 1.5] as const),
]
const clear = (p: Vec3, r: number) => reserved.every(([x, z, d]) => Math.hypot(p.x - x, p.z - z) > r + d)

function promenade() {
  for (let i = -4; i <= 4; i++) put('ground.path', i * 24, 0, 0, 10, '', .021)
  put('prop.lamp', -52, 5, PI, 0, 'on')
  for (const x of lights) put('prop.lamp', x, 7, PI, 0, 'on')
  for (const x of [-104, -96, -88, -32, -24, 8, 16, 80, 88, 96]) put('fence.light', x, 4.27)
  const seats = leftPieces('shore', path, 'builder', 0, clear)
  const pieces = night ? leftPieces('shore', path, look, 0, clear) : seats
  if (!original) pieces.push(...walkPieces('shore', path, look, clear, seats))
  for (const e of pieces) put(e.asset, e.at.x, e.at.z, e.facing, e.variant, e.clip ?? '', e.at.y, e.clipTime, e.scale)

  for (const [i, x] of centres.entries()) {
    const fence = (['fence.wire', 'fence.electric', 'fence.heavy'] as const)[i]!
    const id = [1, 3, 5][i]!
    put('ground.pen', x, -36, 0, id, '', .014).scale.set(48 / 40, 1, 48 / 32)
    for (let k = -20; k <= 20; k += 8) {
      if (k === -12) put('gate.pen', x + k, -12, 0, id, 'closed')
      else put(fence, x + k, -12, 0, 0, 'on')
      put(fence, x + k, -60, PI, 0, 'on')
      for (const s of [-1, 1]) put(fence, x + s * 24, k - 36, s * PI / 2, 0, 'on')
    }
    const stand = i === 1 ? 'platform.deck' : 'platform.viewing'
    put(stand, x + 12, -7.35, PI, 0, '', 0, 0, night ? 1 : 24 * PLAN_LOOK.buildingFill / assetSpec(stand).size[0])
    const species = (['animal.gallimimus', 'animal.stegosaurus', 'animal.apex'] as const)[i]!
    put(species, x - 3, -33, i === 2 ? -1.9 : 1.21, 0, 'idle', 0, 0,
      night ? 1 : Math.min(grow, 48 * PLAN_LOOK.animalMaxPenShare / assetSpec(species).size[2]))
    put('plant.areca', x - 17, -23, i, i)
    put('plant.sea-almond', x + 17, -52, i, i)
    put('plant.rosette', x - 16, -21, .38, 1)
  }
  put('station.security', 32, 13, PI, night || original ? 0 : 12, 'empty', 0, 0,
    night ? 1 : 24 * PLAN_LOOK.buildingFill * .8 / assetSpec('station.security').size[0])
  for (const [x, z] of [[-94, 14], [-47, 13], [-31, 14], [14, 15], [51, 13], [99, 16],
    [-36, -31], [35, -49], [-111, -36], [110, -22]] as const) {
    put('plant.sea-almond', x, z, z, Math.abs(x))
    if (x % 3 || z < 0) put('plant.areca', x + 5, z - 1, x, z)
    put('plant.rosette', x - 1, z + 3, .1, 1)
    put('plant.rosette', x + 1, z + 3, .7, 3)
  }

  if (!night) for (let i = 0; i < 40; i++) {
    const x = -102 + 5.21 * i + .83 * Math.sin(7 * i)
    const lane = i % 2 ? -1 : 1
    const stop = lane < 0 && centres.some(c => Math.abs(x - c - 12) < 7)
    put('person.guest', x, lane * (1.39 + Math.sin(i * .94) * .48), stop ? PI : lane * PI / 2,
      i % count, stop ? 'wave' : 'walk', .021, i * .37 % 1, original ? grow : guestScale(height))
  }
}

function outfits() {
  put('ground.path', 0, 0, 0, 0, '', .021)
  for (let i = 0; i < 12; i++) {
    const x = i % 6 - 2.5, z = Math.floor(i / 6)
    put('person.guest', 1.36 * x, 2.54 * z, .63 * Math.sin(i * 4) + (i === 4 || i === 7 ? PI : 0),
      i % count, i % 4 ? 'walk' : 'wave', .021, i * .31)
  }
  if (night) for (const x of [-5, 5]) put('prop.lamp', x, 3, 0, 0, 'on')
}

// Customer side at catalogue scale. The lamps are ordinary walk fixtures.
function showcase() {
  put('ground.path', 0, 0, 0, 0, '', .021)
  if (night) for (const x of [-6.6, 6.6]) put('prop.lamp', x, 4, 0, 0, 'on')
  if (view.startsWith('stand-')) {
    put('prop.sign.pip', -5.4, .26, .32, 0, '', .021)
    put('prop.ices', -.97, 0, .17, 0, '', .021)
    put('prop.flowerbed', 4.32, .86, -.2, 0, '', .021)
  } else {
    put('prop.flags', -4.38, 0, .15, 0, 'flutter', .021)
    put('prop.bin', 0, .73, -.22, 0, '', .021)
    put('prop.parasol', 4.09, 0, .2, 0, '', .021)
  }
}

function expose() {
  const renderer = new T.WebGLRenderer({ antialias: !night, stencil: !night, preserveDrawingBuffer: true })
  document.body.append(renderer.domElement)
  const shop = lookStock(look)
  put('ground.park', 0, 0).scale.set(2.6, 1, 2.6)
  const study = view === 'hats' || view === 'late'
  if (samples) showcase()
  else if (study) outfits()
  else promenade()
  scene.add(batchCopies(still).root)
  if (night) {
    const print = createNightPrint(renderer)
    print.fit(width, rows)
    const eye = new T.PerspectiveCamera(NIGHT_PRINT.fovDegrees, width / rows, NIGHT_PRINT.near, NIGHT_PRINT.far)
    eye.position.set(study ? 0 : -65, PLAYER.eyeHeight + .021, study ? 7.7 : -.38)
    if (samples) {
      eye.position.set(0, PLAYER.eyeHeight + .021, 10.77)
      eye.lookAt(0, 2.46, 0)
    } else if (study) eye.lookAt(0, 1, 1)
    else eye.lookAt(-56, 1.99, 4.91)
    const range = ([x, , z]: Light) => Math.hypot(x - eye.position.x, z - eye.position.z)
    scene.add(shop.atmosphere())
    shop.setLights({ ...NIGHT_PRINT.lighting, lamps: lamps.sort((a, b) => range(a) - range(b)), time, viewport: print.viewport.toArray() })
    const done = marks(print, eye, lamps, time)
    print.render(scene, eye)
    done()
  } else {
    renderer.setSize(width, rows)
    const camera = createIsoCamera()
    applyIso(camera, { step, target: view === 'counter' ? { x: -61, z: 1 } : { x: 0, z: -24 } }, width / rows)
    if (samples) {
      camera.position.set(1.64, 7.8, 15)
      camera.lookAt(0, 2.04, 0)
      camera.zoom = 2.27
      camera.updateProjectionMatrix()
    } else if (study) {
      camera.position.set(0, 4.4, 11)
      camera.lookAt(0, 1, 1.28)
      camera.zoom = 4.26
      camera.updateProjectionMatrix()
    }
    scene.add(shadowPass(scene.children).mesh)
    shop.setLights({ sun: [-.49, .55, .71] })
    renderer.render(scene, camera)
    console.log(view, renderer.info.render.calls, renderer.info.render.triangles)
  }
}

const control = params.has('before') && !samples
document.title = 'Caldera Reserve · ' + view + (control ? ' · before' : '')
function change(key: string, value: string) {
  if (samples || key === 't') params.delete('before')
  params.set(key, value)
  location.search = params.toString()
}
window.onkeydown = e => {
  if (e.repeat) return
  const i = views.indexOf(view)
  if (e.key === 'ArrowRight') change('view', views[(i + 1) % views.length]!)
  if (e.key === 'ArrowLeft') change('view', views[(i + views.length - 1) % views.length]!)
  if (e.key === 'ArrowUp' || e.key === 'ArrowDown') change('t', String(time + (e.key === 'ArrowUp' ? .25 : -.25)))
  if (e.key.toLowerCase() === 'b') {
    if (samples) return change('view', view.split('-')[0] + (night ? '-day' : '-night'))
    if (control) params.delete('before')
    else params.set('before', '')
    location.search = params.toString()
  }
}
if (control) {
  const originals = import.meta.glob<string>('../../../docs/art/looks/brochure/crowd/*-before.png', { eager: true, import: 'default' })
  const picture = new Image()
  picture.src = originals['../../../docs/art/looks/brochure/crowd/' + view + '-before.png']!
  picture.alt = 'Original ' + view + ' exposure at 1.14 seconds'
  await picture.decode()
  document.body.append(picture)
} else if (params.has('measure')) {
  document.body.textContent = JSON.stringify(measure(count, original ? 3.2 : guestScale(273)))
} else expose()
window.__viewerReady = true
