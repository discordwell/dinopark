import * as T from 'three'
import { assetSpec, type AssetName } from '../../contract/asset-names.ts'
import { getAsset } from '../../assets/registry.ts'
import { Cut, lookStock, tile, worldLights, type Light } from '../../assets/looks/brochure/index.ts'
import { crag, habitats, rosette } from '../../assets/looks/brochure/habitat.ts'
import { PLAYER } from '../../core/data/breach.ts'
import { NIGHT_PRINT as P } from '../../core/data/look.ts'
import { createNightPrint } from '../../game/scene/print.ts'
import { createMarks, tagged } from '../../game/scene/marks.ts'
import type { Exposure } from './views.ts'

const renderer = new T.WebGLRenderer({ preserveDrawingBuffer: true })
renderer.info.autoReset = false
const print = createNightPrint(renderer)
print.fit(320, 180)
const marks = createMarks(print)
const stock = lookStock('breach')
const sky = stock.atmosphere()
const clock = .5
const pi = Math.PI

// No game loop. One request, one exposure, including the hands, the sight
// filter and the depth-tested marks. Preserve the game's near and far planes.
export function photograph({id, d, pool}: Exposure) {
  const camera = new T.PerspectiveCamera(P.fovDegrees, 16 / 9, P.near, P.far)
  const scene = new T.Scene()
  scene.add(camera, sky)
  const lamps: Light[] = []
  const owned: {dispose(): void}[] = []
  function put(name: AssetName, x = 0, z = 0, clip = '', variant = 0, yaw = 0, y = 0) {
    const asset = getAsset(name, assetSpec(name).size, variant, 'breach')
    const o = asset.root
    o.position.set(x, y, z)
    o.rotation.y = yaw
    if (clip) asset.setPose(clip, clock)
    if (name === 'fp.hands') camera.add(o)
    else scene.add(o)
    lamps.push(...worldLights(o))
    owned.push(asset)
    return o
  }
  put('ground.park')
  put('fp.hands', 0, 0, 'walk')
  // Stable framing. In the pool repeat the same walk spill at the target
  // and by the eye (for subjects past the geometry cut). No extra marks.
  let aim = 1.54, x = 0, z = 0, bearing = 0, floor = 0
  let red = false
  switch (id) {
    case 'garden': {
      // Isolate the two rosettes and stone from ground.exhibit's garden.
      // The dilophosaurus stand has the largest multiplier in the park.
      put('person.detail', 0, 0, 'idle', 1, -.25)
      const bed = new Cut(stock)
      bed.surface = tile.outcrop
      for (const side of [-1, 1]) {
        const p = side < 0 ? habitats.dilophosaurus : habitats.tyrannosaurus
        bed.at([side*3.35,.028,0], side < 0 ? -.62 : .51, () => {
          rosette(bed,p,true)
          bed.at([1.44,0,.92], 1, () => rosette(bed,p,false), .68)
          bed.at([-.78,0,1.25], 2, () => crag(bed,p,.66,.93,1))
        }, side < 0 ? 1.4 : .96)
      }
      const mesh = bed.finish(false)
      scene.add(mesh)
      owned.push(mesh.geometry)
      break
    }
    case 'palms': case 'forest': case 'verge': case 'signs': case 'wreck': {
      put('person.detail', 0, 0, 'idle', 1, -.25)
      if (id === 'palms') {
        put('plant.areca', -4.1, -.93)
        put('plant.heliconia', -3, 0, '', 4, .26).scale.setScalar(1.1)
        put('plant.rosette', 2.6, 0, '', 1).scale.setScalar(1.1)
        red = true
      } else if (id === 'forest') {
        put('plant.heliconia', -3, 0, '', 0, .1)
        put('plant.heliconia', 3, 0, '', 5, 1.7)
      } else if (id === 'verge') {
        put('prop.balloons', -2.7, 0)
        put('prop.balloons', -4.25, 0, '', 1)
        put('prop.sign.exhibit', 2.5, 0, '', 1, 1.4)
        put('prop.flowerbed', 4.9, 0, '', 0, 1.57)
      } else if (id === 'signs') {
        put('prop.sign.regulation', -4.85, 0, '', 0, 1.45)
        put('prop.bin', -2.3, 0, '', 0, 1.57)
        put('plant.rosette', 2, 0, '', 0)
        put('plant.rosette', 4.3, 0, '', 3)
      } else {
        put('prop.jeep', -3.5, 0, 'wreck', 0, -.42)
        put('fence.broken', 7.1, 0, '', 0, pi)
      }
      break
    }
    case 'open': case 'closed': case 'break': case 'loose': case 'across':
      put('ground.path', 0, 11, '', 0, 0, .02).scale.x = 1/3
      if (id === 'break' || id === 'loose') put('fence.broken', 0, 0, '', id === 'loose' ? 1 : 105)
      else put('gate.pen', 0, 0, id === 'closed' ? 'closed' : 'open', 105)
      for (const s of [-1, 1]) put('fence.electric', 8.06*s, 0, 'dead')
      bearing = id === 'across' ? .88 : -.13
      aim = 2.68
      break
    case 'dead': case 'held': case 'on': case 'switch': case 'holding': {
      const clip = id === 'on' ? 'on' : id === 'held' || id === 'holding' ? 'hold' : 'dead'
      const u = id === 'switch' || id === 'holding' ? 0 : -2.6
      put('marker.relay', u, 0, clip)
      put('relay.box', u, 0, clip)
      if (u) {
        put('platform.viewing', -7.8, -5)
        put('prop.lamp', 3, 0, 'on')
        aim = d >= 10 ? 5.26 : 2.1
      } else aim = 1.35
      break
    }
    case 'front': case 'east': case 'west': case 'rear': case 'corner': case 'dome': {
      const yaw = { front: 0, east: -pi/2, west: pi/2, rear: pi, corner: -.75*pi, dome: 0 }[id]
      if (id === 'dome') put('building.bunker', 0, -7, 'closed')
      else put('building.strongpoint', 0, id === 'corner' ? -12 : -10, 'closed', 405, yaw)
      aim = 5
      break
    }
    default:
      put('ground.service-road', 0, 0, '', 16, 0, .014)
      put('station.security', 0, 0, id === 'inlet' ? 'unpowered' : id === 'vacant' ? 'empty' : 'staffed',
        id === 'pickup' ? 7 : id === 'issued' ? 13 : id === 'stocked' ? 19 : 1)
      z = 2.19
      aim = 1.94
      if (id === 'side') { bearing = pi/2; x = 3; z = 0 }
      if (id === 'back') { bearing = pi; z = -2.09 }
      if (id === 'oblique') bearing = -.53
      if (id === 'inlet') { x = 2.16; z = 2.43; aim = 1.19 }
      if (id === 'room') { x = -1.42; z = -1.48; floor = .29; aim = 1.69 }
  }
  const ex = x + d*Math.sin(bearing), ez = z + d*Math.cos(bearing)
  camera.position.set(ex, PLAYER.eyeHeight + floor, ez)
  camera.lookAt(x, aim, z)
  if (pool) {
    lamps.push(red ? [0, 4.51, 1.4, -6] : [x+1.2, 6.07, z+2, 11])
    if (d >= 20) lamps.push([ex-3.2, 6.07, ez-1, 11])
  }
  const dist = ([u,,v]: Light) => (u-ex)**2 + (v-ez)**2
  lamps.sort((a,b) => dist(a)-dist(b))
  marks.set(lamps.filter(tagged), camera, clock, {
    holds: id === 'held' || id === 'holding' ? [{ x: id === 'held' ? -2.6 : 0, y: 2.55, z: 0, share: .5 }] : [],
  })
  stock.setLights({ lamps: lamps.slice(0,16), time: clock, viewport: [320,180], print: true })
  renderer.info.reset()
  print.render(scene, camera)
  const { triangles, calls } = renderer.info.render
  const data = renderer.domElement.toDataURL()
  for (const asset of owned) asset.dispose()
  return { data, triangles, calls }
}
declare global { interface Window { nightRead: typeof photograph } }
window.nightRead = photograph
