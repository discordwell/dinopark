import * as T from 'three'
import { getAsset } from '../../assets/registry.ts'
import { leftPieces, lookStock, shadowPass, worldLights, type Light } from '../../assets/looks/brochure/index.ts'
import { assetSpec, type AssetName } from '../../contract/asset-names.ts'
import { PLAYER } from '../../core/data/breach.ts'
import { NIGHT_PRINT } from '../../core/data/look.ts'
import { createNightPrint } from '../../game/scene/print.ts'
import { marks } from '../night/signs.ts'
import { ranges, room, rows, views } from './views.ts'

const sheet = document.querySelector('canvas')!
const ctx = sheet.getContext('2d')!
ctx.imageSmoothingEnabled = false
const day = new T.WebGLRenderer({ antialias: true, stencil: true, preserveDrawingBuffer: true })
day.setSize(960, 540)
day.setClearColor(0x58965c)
const night = new T.WebGLRenderer({ preserveDrawingBuffer: true })
const print = createNightPrint(night)
print.fit(960, 540)
const { near, far, fovDegrees } = NIGHT_PRINT
const eye = new T.PerspectiveCamera(fovDegrees, 16 / 9, near, far)
const scene = new T.Scene(), sky = lookStock('breach').atmosphere()
const time = 1.14
const distances = [10, 4, .8]

function frame(index: number, col: number) {
  const row = rows[index] ?? rows.at(-1)!
  const [name, asset, variant, width, height] = row
  const dayView = col < 0
  const look = dayView ? 'builder' : 'breach'
  const lights: Light[] = [], release: (() => void)[] = []
  function put(id: AssetName, x = 0, y = 0, z = 0, yaw = 0, v = 0, clip = '') {
    const item = getAsset(id, assetSpec(id).size, v, look)
    if (clip) item.setPose(clip, time)
    item.root.position.set(x, y, z)
    item.root.rotation.y = yaw
    lights.push(...worldLights(item.root))
    scene.add(item.root)
    release.push(() => item.dispose())
    return item.root
  }
  put('ground.park')
  const bearing = views[index] === 'bearing'
  const shift = views[index] === 'shift'
  const walk = views[index] === 'walk'
  const seat = dayView && asset === 'prop.left' && variant !== 0
  const ramp = asset === 'prop.balloons' && (dayView || variant === 0)
  put('ground.path', 0, .02).scale.set(name === 'shuttle' ? 1.2 : .34, 1, 3)
  if (walk && col < 6) {
    const run = leftPieces('plate', [{ x: 0, y: .02, z: 12 }, { x: 0, y: .02, z: -12 }], look, col)
    for (const e of run) put(e.asset, e.at.x, e.at.y, e.at.z, e.facing, e.variant)
    const target = run.at(-1)!.at
    eye.position.set(0, .02 + PLAYER.eyeHeight, Math.sqrt(4 ** 2 - target.x ** 2))
    eye.lookAt(target.x, .26, target.z)
  } else if (bearing) {
    put('marker.relay', 0, 0, 0, 0, 0, 'dead')
    put('platform.viewing')
  } else {
    if (seat) put('prop.bench', 0, .02, -.05)
    if (ramp) put('fence.light', 1.45, .02)
    put(asset, 0, seat ? .504 : ramp ? 1.52 : .02, 0, 0, walk && col !== 6 ? 6 + variant : variant, name === 'station' ? 'staffed' : '')
  }
  if (dayView) {
    const h = width * 9 / 16
    const lens = new T.OrthographicCamera(-width / 2, width / 2, h / 2, -h / 2, 1, 720)
    const focus = height + (seat ? .504 : ramp ? .58 : 0)
    lens.position.set(Math.sqrt(600), 20 + focus, Math.sqrt(600))
    lens.lookAt(0, focus, 0)
    const pass = shadowPass(scene.children)
    scene.add(pass.mesh)
    lookStock('builder').setLights({ sun: [-.49, .55, .71] })
    day.render(scene, lens)
    pass.dispose()
  } else {
    const d = distances[col]!
    const close = d < 1
    function face(x: number, y: number, z: number, yaw = 0, range = d) {
      eye.position.set(x + range * Math.sin(yaw), PLAYER.eyeHeight + .02, z + range * Math.cos(yaw))
      eye.lookAt(x, y, z)
    }
    function inside(x: number, z: number, u: number, y: number, v: number) {
      eye.position.set(x, PLAYER.eyeHeight + .31, z)
      eye.lookAt(u, y, v)
    }
    if (bearing) face(0, 9.76, 0, 0, ranges[col])
    else if (walk) {
      if (col === 6 || col === 7) inside(-1.5, .94, .53, 1.817, 1.34)
      if (col === 8) inside(-1.87, 1.8, -.56, 1.49, -1.55)
    } else if (shift) {
      switch (room[col]) {
        case 'rear': face(0, 2, -2.1, 2.79, 26); break
        case 'side': face(3.1, 2, 0, 1.13, 15); break
        case 'approach': face(0, 2, 2.19, .56, 15); break
        case 'window': face(.28, 1.9, 2.19, -.27, 1.67); break
        case 'door': inside(-1.87, 1.93, -.67, 1.52, -1.68); break
        case 'inside': inside(-1.85, 1.05, .18, 1.54, -1.49); break
        case 'rack': inside(-1.49, .383, -1.44, 1.57, -1.57); break
        case 'desk': inside(-.6, .18, .75, 1.42, -1.28); break
        case 'board': inside(-1.65, -.36, -2.72, 1.78, -.5); break
      }
    } else switch (name) {
      case 'station': face(close ? .12 : 0, 1.91, 2.19); break
      case 'shuttle': face(1.32, close ? .54 : 1.58, d === 10 ? 1 : close ? 4.1 : 3.14, Math.PI / 2 - (close ? 0 : .38)); break
      case 'welcome': face(close ? -.32 : 0, close ? 2.42 : 1.77, .71, .08); break
      case 'balloons': face(-.28, close ? 2.87 : 2.17, close ? .38 : .26); break
      case 'parcel': face(.18, close ? 2.07 : 1.31, .45); break
      case 'exhibit': face(close ? -.35 : 0, close ? 1.45 : 1.12, .24, .13); break
      case 'bench': face(0, .54, .21, .18); break
      default: face(0, variant < 2 ? .27 : .12, 0, .12)
    }
    scene.add(sky)
    const dist = ([x, , z]: Light) => Math.hypot(x - eye.position.x, z - eye.position.z)
    lookStock('breach').setLights({ ...NIGHT_PRINT.lighting, lamps: lights.sort((a, b) => dist(a) - dist(b)), time, viewport: [320, 180] })
    const done = marks(print, eye, lights, time)
    print.render(scene, eye)
    done()
  }
  scene.clear()
  release.forEach(dispose => dispose())
  return (dayView ? day : night).domElement
}

// Keep the middle 640 columns of a 960 × 540 builder study and all the
// pixels of each print. Inspect a single photograph with up/down.
function photograph(index: number, zoom = 0) {
  const study = index < rows.length
  if (zoom) ctx.drawImage(frame(index, zoom - (study ? 2 : 1)), 0, 0, 960, 540)
  else {
    if (study) ctx.drawImage(frame(index, -1), 160, 0, 640, 540, 0, 0, 640, 540)
    for (let i = 0; i < (study ? 3 : 9); i++)
      ctx.drawImage(frame(index, i), study ? 640 : 320 * (i % 3), Math.floor(study ? i : i / 3) * 180)
  }
  document.title = 'Caldera Reserve · ' + views[index] + (zoom ? ' · ' + zoom : '')
}
declare global { interface Window { leftShot: (i: number) => string } }
window.leftShot = i => { photograph(i); return sheet.toDataURL() }
let index = Math.max(0, views.findIndex(v => v === new URLSearchParams(location.search).get('view')))
let zoom = 0
function turn(step: number) {
  index = (index + step + views.length) % views.length
  zoom = 0
  photograph(index)
}
sheet.onclick = () => turn(1)
window.addEventListener('keydown', e => {
  if (e.repeat) return
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') turn(e.key === 'ArrowLeft' ? -1 : 1)
  if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
    const count = index < rows.length ? 5 : 10
    zoom = (zoom + (e.key === 'ArrowUp' ? -1 : 1) + count) % count
    photograph(index, zoom)
  }
})
photograph(index)
window.__viewerReady = true
