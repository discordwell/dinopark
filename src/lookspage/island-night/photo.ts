import * as T from 'three'
import type { AssetInstance } from '../../contract/assets.ts'
import { lookStock, worldLights, type Light } from '../../assets/looks/brochure/index.ts'
import { NIGHT_PRINT as P } from '../../core/data/look.ts'
import { createNightPrint } from '../../game/scene/print.ts'
import { kit } from '../../assets/looks/brochure/island-night/stock.ts'
import {
  islandNight as night,
  gateOf,
  workPoints,
  type PlaneState,
  type Terrain,
  type PenState,
} from '../../assets/looks/brochure/island-night/index.ts'

const renderer = new T.WebGLRenderer({ preserveDrawingBuffer: true })
renderer.info.autoReset = false
const print = createNightPrint(renderer),
  stock = lookStock('breach')
const frame = document.createElement('canvas').getContext('2d')!
export const canvas = frame.canvas
canvas.width = 1280
canvas.height = 800
frame.imageSmoothingEnabled = false
print.fit(1280, 800)

export function photograph(view: string) {
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(P.fovDegrees, 1.6, P.near, P.far)
  scene.add(camera, stock.atmosphere())
  const fixtures: Light[] = [],
    assets: AssetInstance[] = []
  function put(a: AssetInstance, x = 0, z = 0, yaw = 0, y = 0) {
    a.root.position.set(x, y, z)
    a.root.rotation.y = yaw
    scene.add(a.root)
    fixtures.push(...worldLights(a.root))
    assets.push(a)
    return a
  }
  function eye(x: number, z: number, u: number, v: number, h = 1.65, grade = 0) {
    camera.position.set(x, grade + 1.65, z)
    camera.lookAt(u, h + grade, v)
  }
  const [name, range] = view.split('-') as [string, string]
  if (!['land', 'tour', 'track', 'roam', 'town'].includes(name)) put(kit('ground.park'), 0, 0, 0, -0.026)
  // A short approach past the last palms on the verge. No camera
  // lights. The same kit post and its normal spill serve both ways.
  if (range === '30' || ['held', 'den', 'out'].includes(name)) {
    for (const s of [-1, 1]) {
      put(kit('plant.areca', 3), s * 10.72, 12, 1.14 * s)
      put(kit('plant.heliconia', 1), s * 8.42, 13, 1.74 * s)
    }
    if (range === '30' && name !== 'cargo') {
      put(kit('ground.path', 5), 0, 23, 0, 0.005)
      put(kit('prop.lamp', 200, 'on'), 5.13, 18)
    }
  }
  if (['whole', 'wrecked', 'overrun'].includes(name)) {
    const whole = name === 'whole'
    put(night('airstrip'), 0, 50, -Math.PI / 2)
    put(night('plane', { plane: name as PlaneState, filled: 2 }), 0, 0, 0, 0.12)
    if (range === '150') {
      eye(0, 150, 0, 0, 5, 0.12)
      for (const s of [-1, 1]) put(kit('plant.areca', 3), s * 18.61, 122, s * 1.12)
    }
    if (range === '40') eye(-13, Math.sqrt(1431), 0, 0, 4.2, 0.12)
    if (range === 'socket') eye(-3.79, 14.47, -2.61, 12.54, 1.22, 0.12)
    if (range === 'door') eye(-10.2, 6.1, -2.67, 5.41, whole ? 2.27 : 1.9, 0.12)
  }
  if (name === 'air') {
    put(night('airstrip'), 0, 50, -Math.PI / 2)
    put(night('plane', { filled: range === 'ready' ? 4 : 2 }), 0, 0, 0, 0.12)
    if (range === 'nest') eye(-12.48, 18, -8, 11, 1.18, 0.12)
    if (range === 'cargo') eye(-12.75, -6, -2.7, -2.3, 3.6, 0.12)
    if (range === 'ready') eye(-8.75, 5.4, -2.58, 5.4, 3.26, 0.12)
  }
  if (name === 'jet') {
    put(night('runway'), 0, 50, -Math.PI / 2)
    put(night('plane', { plane: 'wrecked', sockets: Number(range), filled: 2, runway: true }), 0, 0, 0, 0.12)
    eye(-6, 50, 0, 0, 5, 0.12)
  }
  if (name === 'trail') {
    put(night('pen', { pen: 'out' }), 0, -36)
    eye(-1, 10.54, -0.7, 6.4, 0.22)
  }
  if (name === 'job') {
    put(night('fuel', { job: 'ready' })).setPose('hold', 0.51)
    eye(-1, 7.98, 0, 5.5, 1.48)
  }
  if (['held', 'out', 'den', 'gate'].includes(name)) {
    const side = view.split('-')[2]
    const species = side === '96' ? 'triceratops' : side === '120' ? 'diplodocus' : 'gallimimus'
    const [x, , z] = gateOf(species)
    const gate = put(night('pen', { species, pen: name === 'gate' ? 'held' : (name as PenState) }), -x, -z)
    if (name === 'held')
      put(
        kit(`animal.${species}`, 0, 'walk'),
        !side ? -0.32 : side === '96' ? -1.04 : -3.14,
        !side ? -1.68 : side === '96' ? -2.31 : -4.12,
        1.53,
      ).setPose('walk', 0.51)
    if (name === 'den') {
      put(kit('animal.velociraptor', 0, 'eat'), -1.41, -1.23, 2.37).setPose('eat', 1.81)
      put(kit('animal.velociraptor', 0, 'idle'), 1.27, -1.24, -0.61).setPose('idle', 0.33)
    }
    if (name === 'gate') {
      gate.setPose(range, 0)
      put(kit('animal.gallimimus', 0, 'walk'), 0, range === 'in' ? -0.25 : 0.27, range === 'in' ? Math.PI : 0).setPose(
        'walk',
        0.44,
      )
      eye(1.97, 7, 0, 0, 1.87)
    } else if (range === '20') eye(-4, Math.sqrt(384), 0, 0, side === '120' ? 3.62 : 1.75)
    else eye(-0.64, 4.96, 0, 0, name === 'held' ? 2.05 : name === 'out' ? 0.45 : 1.31)
  }
  if (name in workPoints || name === 'pen') {
    const state = range === 'taken' ? 'taken' : 'ready'
    const [x, y, z] = name === 'pen' ? ([-5.71, 0, 1.36] as const) : workPoints[name as keyof typeof workPoints]
    if (name === 'pen') put(night('pen', { species: 'triceratops', pen: 'out', job: state }), 4, -48)
    else put(night(name as keyof typeof workPoints, { job: state, full: true }))
    if (range === '30') eye(-3, Math.sqrt(891), 0, 0, name === 'resort' ? 6 : 3.1)
    else if (range === 'pool') eye(6.41, 15.81, 3.42, 10.53, 1.19)
    else {
      eye(x - 0.63, z + 2.58, x, z, 1.42 + y)
      if (range === 'job') put(kit('prop.keycap'), x, z + 0.54, 0, y + 1.716)
    }
  }
  if (name === 'station' || name === 'armoury' || name === 'shelter') {
    put(night(name === 'shelter' ? 'guestShelter' : name, { rounds: 8 }))
    if (range === '30') eye(0, 30, 0, 0, 2.34)
    else if (range === 'faces') eye(-3.26, 10.42, -3, 6.4)
    else eye(0.14, 8.72, 0, 1.91, 2.59)
  }
  if (name === 'boat' || name === 'jeep') {
    put(night('guestEscape', { boat: name === 'boat' }))
    eye(5.28, 12.47, 0, 1, 1.02)
  }
  if (name === 'control' || name === 'restaurant' || name === 'lodge') {
    put(night(name))
    eye(-6, 24, 0, 0, name === 'restaurant' ? 5.31 : 6.19)
  }
  if (name === 'land') {
    const beach = range === 'beach'
    put(
      night('ground', {
        terrain: range as Terrain,
        zone: 19,
        coast: beach,
        clear: range === 'high' ? [[0, 0, 3, 4]] : [],
      }),
    )
    if (beach) {
      put(kit('plant.areca', 2), 10, 109, 1.7)
      eye(3, 110, 15, 115, 0.76)
    } else if (range === 'high') eye(0, 0, -2.2, -8, 2.58)
    else eye(0, 0, 0, -8, 1.38)
  }
  if (name === 'town') {
    put(night('ground', { terrain: 'scrub', zone: 21, clear: [[0, 0, 360, 9]] }))
    put(night('townRoad'))
    put(night('town'), Number(range), 0, -Math.PI / 2)
    eye(0.64, 0.31, 60, 0, -0.68)
  }
  if (name === 'track' || name === 'roam' || name === 'tour') {
    const tours = name !== 'roam'
    put(
      night('ground', {
        terrain: 'grass',
        zone: 7,
        clear: tours
          ? [
              [0, -75, 188, 10],
              [-98, 0, 10, 128],
              [-136, -28, 28, 25],
            ]
          : [[-13, 15, 80, 9]],
      }),
    )
    put(night(tours ? 'track' : 'roam'))
    if (name === 'track') eye(-61, -75, -25, -75.5, 1.95)
    if (name === 'roam') eye(-32, 15.6, 0, 14.5, 0.41)
    if (name === 'tour') {
      put(night('shed', { job: 'ready' }), -136, -28, Math.PI / 2)
      put(night('station', { rounds: 9 }), -114, -45, Math.PI / 2)
      put(night('pen', { species: 'gallimimus', pen: 'out' }), -138, 60)
      put(night('field', { grown: true }), 0, 24)
      put(night('fence'), 0, 105)
      put(night('moat'), 0, 82)
      put(kit('animal.velociraptor', 0, 'walk'), -119, -25, 2)
      put(kit('animal.velociraptor', 0, 'idle'), -123, -31, -0.65)
      eye(-100, -27, -136, -31, 3.1)
    }
  }
  if (name === 'edge') {
    put(night('moat'), 0, -14)
    put(night('fence'), 0, -27)
    put(kit('prop.lamp', 202, 'on'), 7.6, -1.27)
    eye(0, 0, 11, -17, 1.38)
  }
  if (name === 'field') {
    put(night('field', { grown: true }))
    eye(0, 4, 12, 3, 1.86)
  }
  const d = ([x, , z]: Light) => Math.hypot(camera.position.x - x, camera.position.z - z)
  const lamps = fixtures
    .filter((l) => d(l) < 34)
    .sort((a, b) => d(a) - d(b))
    .slice(0, 16)
  stock.setLights({ ...P.lighting, lamps, time: 8, viewport: [print.viewport.x, print.viewport.y] })
  renderer.info.reset()
  print.render(scene, camera)
  const { triangles, calls } = renderer.info.render
  frame.drawImage(renderer.domElement, 0, 0, 1280, 800)
  for (const a of assets) a.dispose()
  return { triangles, calls, lamps: lamps.length }
}
