import * as T from 'three'
import { assetSpec, type AssetName } from '../../contract/asset-names.ts'
import { getAsset } from '../../assets/registry.ts'
import { exhibitPieces, lookStock, shadowPass, worldLights, type Light } from '../../assets/looks/brochure/index.ts'
import { PLAYER } from '../../core/data/breach.ts'
import { NIGHT_PRINT } from '../../core/data/look.ts'
import { createNightPrint } from '../../game/scene/print.ts'
import { createMarks, tagged } from '../../game/scene/marks.ts'
import type { View } from './views.ts'

const renderer = new T.WebGLRenderer({ preserveDrawingBuffer: true, antialias: false, stencil: true })
const print = createNightPrint(renderer)
print.fit(960,540)
renderer.info.autoReset = false
const marks = createMarks(print)
const { near, far, fovDegrees } = NIGHT_PRINT
const clock = .5
let release: (() => void)[] = []

// Each pair has the same placements, lens, pose and time across revisions.
// Day takes the builder camera over the subject, including its plan-only number.
function expose(view: View, day = false) {
  for (const drop of release) drop()
  release = []
  const look = day ? 'builder' : 'breach'
  const stock = lookStock(look)
  const scene = new T.Scene(), lamps: Light[] = []
  const eye = new T.PerspectiveCamera(fovDegrees, 16/9, near, far)
  const plan = new T.OrthographicCamera(-16,16,9,-9,1,720)
  scene.add(eye)
  const pi = Math.PI
  function put(name: AssetName, x = 0, z = 0, yaw = 0, variant = 0, clip = '', y = 0) {
    const a = getAsset(name, assetSpec(name).size, variant, look)
    if (clip) a.setPose(clip, clock)
    const o = a.root
    o.position.set(x, y, z)
    o.rotation.y = yaw
    if (assetSpec(name).pivot === 'eye') eye.add(o)
    else scene.add(o)
    if (!day) lamps.push(...worldLights(o))
    release.push(() => a.dispose())
    return o
  }
  function face(x: number, z: number, tx: number, tz: number, ty: number, width = 26, floor = 0) {
    eye.position.set(x, PLAYER.eyeHeight + floor, z)
    eye.lookAt(tx, ty, tz)
    plan.position.set(tx + 60, ty + 49, tz + 60)
    plan.lookAt(tx, ty, tz)
    plan.zoom = 32 / width
    plan.updateProjectionMatrix()
  }
  function walk(z: number, length = 36, x = 0) {
    put('ground.path', x, z, 0, 0, '', .02).scale.set(8/24, 1, length/24)
  }
  function verge(x: number, z: number, seed = 0) {
    put('plant.areca', x, z, seed, seed)
    put('plant.heliconia', x + 1.3, z + 1.2, -.41, day ? seed : seed + 3)
    put('plant.rosette', x - 1.1, z + 1.37, 1.2, seed)
  }
  const post = (x: number, z: number, on = true) => put('prop.lamp', x, z, 0, 0, on ? 'on' : 'dead')
  function pen(marsh: boolean) {
    const e = exhibitPieces(marsh ? 'diplodocus' : 'tyrannosaurus', {x:-36,z:-72,span:72}, marsh ? 0 : 2)[0]!
    put(e.asset, 0, -36, 0, e.variant, '', .02).scale.setScalar(e.scale)
  }
  put('ground.park')
  switch (view) {
    case 'outside':
      walk(-8, 48)
      post(-4.8, -4)
      put('prop.left', -1.13, 1, .6, 0, '', .021)
      verge(6.3,-7)
      verge(-7,-13,1)
      for (let j = -3; j <= 3; j++) put('fence.electric',8*j,-17,0,0,'on')
      put('marker.relay', 3,-21,0,0,'dead')
      face(0,6,0,-5,1.36,32)
      break
    case 'ices':
      walk(-5, 44)
      put('prop.ices', -6.1,0,1.06)
      put('prop.left', -1.93,3,-.6,2,'',.021)
      verge(-8.3,-6)
      verge(6.3,-10,2)
      post(4.9,-11)
      put('platform.viewing',0,-19)
      face(-1,8,-3,-.3,1.69,21)
      break
    case 'fence':
      pen(false)
      put('ground.path', 0,4.1,0,0,'',.02).scale.z = 1/3
      for (let j = -3; j < 3; j++) put('fence.wire',j*8+4,0)
      verge(-6.5,-9,1)
      post(7.3, 1.2)
      face(-.8,4.15,.27,0,1.49,16)
      break
    case 'empty':
      walk(-8,54)
      verge(7.5,-12,1)
      verge(-9,-18,2)
      post(-4.9,-14)
      for (let j=-2;j<=2;j++) put('fence.wire',j*8,-23)
      face(0,4,.05,-8,1.1,37)
      break
    case 'gate':
    case 'number':
      pen(false)
      walk(13,26)
      put('gate.pen',0,0,0,day ? 3 : 103, day ? 'closed' : 'open')
      for (const s of [-1,1]) {
        put(!day && s < 0 ? 'fence.broken' : 'fence.electric',8.06*s,0,0,1,day ? 'on' : '')
        put('fence.electric',16.06*s,0,0,0,day ? 'on' : 'dead')
      }
      verge(7.2, 4.3)
      if (view === 'gate') face(-1.85,9.6,-.4,0,1.88,28)
      else face(2.04,5.1,3.1,.4,3.06,17)
      break
    case 'feed':
      pen(false)
      for (let j = -2; j <= 2; j++) put('fence.electric',j*8,0,0,0,'on')
      post(6.7,2)
      face(-.5,6.4,1.35,0,1.94,19)
      break
    case 'seal':
    case 'woken':
    case 'grille':
    case 'counter':
    case 'plate':
      put('ground.service-road',0,0,0,16,'',.014)
      put('station.security',0,0,0, day ? 12 : 0, view === 'counter' || view === 'woken' || view === 'seal' ? 'staffed' : 'unpowered')
      if (view === 'grille') face(-.9,4.17,-.42,1.87,2.1,15)
      else if (view === 'seal') face(-.95,-2.8,-1,-2.09,1.73,13)
      else if (view === 'woken') face(-.64,-1.13,-.64,-1.82,1.65,13)
      else if (view === 'plate') face(.97,-2.52,.63,-2.05,1.6,13)
      else face(-2.86,9.43,-.37,1.87,1.83,16)
      break
    case 'dome':
      walk(24,32)
      put('building.bunker',0,0,pi,0,day ? 'closed' : 'breached')
      verge(-10,6,2)
      verge(10,1)
      post(4.9,16,false)
      face(-1,23,0,3,2.54,42)
      break
    case 'pond':
      pen(true)
      face(0,-44,2,-53,.52,45)
      break
    case 'hall':
      put('building.visitor-center')
      walk(27,24)
      verge(-13,11,2)
      face(1,24,0,5,4,49)
      break
    case 'arch':
      put('building.visitor-center')
      walk(-27,24)
      verge(-14,-10,1)
      post(5,-18)
      face(0,-31,0,-10,4.8,47)
      break
    case 'pad':
      put('building.strongpoint',0,0,0,131,'open')
      face(-1,8.2,0,0,8.1,41,8.01)
      break
    case 'river':
      for (const i of [-1,0,1]) put('ground.water',24*i,0,0,10)
      verge(4.1,-11)
      verge(-7.4,-11,2)
      post(-3,-11)
      post(4.3,11)
      face(-1,14,1,2,.65,44)
      break
    case 'silhouette':
      walk(-7,48)
      put('animal.apex',-.5,-16,1.37,0,'idle')
      verge(-7,-12,2)
      verge(10,-18,1)
      post(4.9,-4,false)
      face(-1,5,0,-16,2.6,42)
      break
    case 'switch':
      walk(12,24)
      put('platform.viewing')
      put('relay.box',0,0,0,0,'dead')
      put('marker.relay',0,0,0,0,'dead')
      face(1.3,4.3,0,.32,1.65,25)
      break
  }
  if (day) {
    const shadows = shadowPass(scene.children.slice(1))
    scene.add(shadows.mesh)
    release.push(() => shadows.dispose())
    scene.background = new T.Color('#139ec5')
  } else {
    scene.add(stock.atmosphere())
    put('fp.hands',0,0,0,0,'walk')
    if (view === 'fence' || view === 'empty') {
      put('fp.rifle',0,0,0,0,'walk')
      put('fp.flare',0,0,0,0,'idle')
    }
    const dist = ([x,,z]: Light) => (x-eye.position.x)**2 + (z-eye.position.z)**2
    lamps.sort((a,b) => dist(a)-dist(b))
    marks.set(lamps.filter(tagged),eye,clock)
  }
  stock.setLights({ lamps, time: clock, viewport: [320,180] })
  const gl = renderer.getContext()
  const pixel = new Uint8Array(4)
  function photograph() {
    renderer.info.reset()
    const start = performance.now()
    if (day) renderer.render(scene,plan)
    else print.render(scene,eye)
    gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
    const ms = performance.now() - start
    const { triangles, calls } = renderer.info.render
    return { triangles, calls, ms }
  }
  photograph() // settle uploads and program compilation
  const cost = photograph()
  return { ...cost, png: renderer.domElement.toDataURL() }
}
declare global { interface Window { nightLight: typeof expose } }
window.nightLight = expose
