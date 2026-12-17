import * as T from 'three'
import { assetSpec, type AssetName } from '../../contract/asset-names.ts'
import { getAsset } from '../../assets/registry.ts'
import { Cut, lookStock, worldLights, type Light } from '../../assets/looks/brochure/index.ts'
import { PLAYER } from '../../core/data/breach.ts'
import { NIGHT_PRINT } from '../../core/data/look.ts'
import { createNightPrint } from '../../game/scene/print.ts'
import { marks } from '../night/signs.ts'
import { feedCable } from '../../assets/looks/brochure/power.ts'
import { views } from './views.ts'

const params = new URLSearchParams(location.search)
const baseline = params.has('baseline') // Shot on the parent tree, before any of the new states existed.
const renderer = new T.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true })
const print = createNightPrint(renderer)
print.fit(960, 540)
const canvas = renderer.domElement
const control = document.createElement('canvas')
control.width = 320
control.height = 180
control.style.width = '960px'
document.body.append(canvas, control)
const stock = lookStock('breach')
const { near, far, fovDegrees } = NIGHT_PRINT
const camera = new T.PerspectiveCamera(fovDegrees, 16 / 9, near, far)
const scene = new T.Scene(), set = new T.Group()
scene.add(camera, stock.atmosphere(), set)
let seconds = Number(params.get('t') ?? 0)

function photograph(index: number) {
  const { group, state, row, d } = views[index]!
  const close = d < 1
  const time = seconds + (state === 'later' ? 2.5 : .5)
  const lights: Light[] = [], release: (() => void)[] = []
  function put(name: AssetName, clip = '', variant = 0, x = 0, z = 0, yaw = 0, y = 0) {
    const asset = getAsset(name, assetSpec(name).size, variant, 'breach')
    if (clip) asset.setPose(clip, time)
    asset.root.position.set(x, y, z)
    asset.root.rotation.y = yaw
    lights.push(...worldLights(asset.root))
    set.add(asset.root)
    release.push(() => asset.dispose())
    return asset.root
  }
  function face(x: number, y: number, z: number, yaw = 0) {
    camera.position.set(x + d * Math.sin(yaw), PLAYER.eyeHeight, z + d * Math.cos(yaw))
    camera.lookAt(x, y, z)
  }
  put('ground.park')
  if (group !== 'flowers') put('ground.path', '', 0, 0, 12, 0, .02).scale.x = group === 'gate' ? .34 : 1
  switch (group) {
    case 'gate': {
      put('ground.pen', '', 5, 0, -16, 0, .01)
      if (state === 'post') {
        put('fence.broken', '', baseline ? 0 : 1)
        put('prop.jeep', 'wreck', 0, -4.73, 2.64, .94)
        face(close ? 3.66 : 1.45, d === 10 ? 2.04 : 1.69, .04, -.12)
        break
      }
      const closed = state === 'closed'
      put('gate.pen', closed ? 'closed' : 'open', baseline ? 5 : 105)
      for (const s of [-1, 1]) {
        if (state === 'overlap' && s === -1) put('fence.broken', '', baseline ? 0 : 1, baseline ? 0 : -8.06)
        else put('fence.electric', closed ? 'on' : 'dead', 0, s * 8.06)
      }
      if (state === 'overlap') face(3.36, d === 10 ? 2.5 : 1.97, .82, .61)
      else if (close) face(0, closed ? 1.71 : .03, closed ? .58 : .1)
      else face(0, d === 10 ? 2.34 : 1.47, .2)
      break
    }
    case 'vault':
    case 'count': {
      const n = group === 'count' ? row + 1 : 6
      const open = state === 'clear'
      const mask = state === 'dead' ? 0 : 21 & ((1 << n) - 1) & ~(1 << (n - 1))
      put('building.strongpoint', open ? 'open' : 'closed', n * 64 + mask)
      if (d === 10) face(0, 2.76, 9.8)
      else if (state === 'bar' || open) face(0, close ? 1.67 : 2.13, 9.8)
      else face(close ? 3.23 : 3.72, 1.8, close ? 9.95 : 9.8)
      break
    }
    case 'station':
    case 'circuit': {
      if (group === 'circuit' && row > 0) {
        put('platform.viewing')
        put('marker.relay', state)
        put('relay.box', state)
        face(0, d === 10 ? 5.1 : close ? 1.8 : 1.53, .45)
      } else {
        const waiting = state === 'unpowered' || state === 'later' || state === 'inlet'
        put('station.security', waiting ? (baseline ? 'empty' : 'unpowered') : state)
        // The level owns this run beyond the slab. The sample turns east.
        if (!baseline && waiting) {
          const lead = new Cut(stock)
          feedCable(lead, [[3.425, .379, 2.46], [3.84, .09, 2.84], [4.81, .09, 3.11], [16, .09, 3.11]])
          const mesh = lead.finish(false)
          set.add(mesh)
          release.push(() => mesh.geometry.dispose())
        }
        if (state === 'inlet') face(close ? 2.53 : 2.18, close ? .96 : 1.34, 2.4, .28)
        else if (close && state === 'later') face(1.85, 1.96, 1.92)
        else if (close) face(-1.87, 1.84, 1.97)
        else face(0, 1.84, 2.19)
      }
      break
    }
    case 'dome':
      put('building.bunker', baseline && state === 'open' ? 'closed' : state, 0, 0, 0, Math.PI)
      face(0, d === 10 ? 2.54 : 1.63, 7.31)
      break
    case 'rail':
      for (const x of [-8, 0, 8]) put('fence.light', '', x || (baseline && row === 2) ? 0 : row, x, 0, Math.PI)
      face(close && row === 2 ? 1.64 : close && row === 1 ? 1.27 : 0, row === 2 && close ? .28 : 1.05, .15)
      break
    case 'flowers': {
      put('plant.areca', '', 0, -2.32, -1.48)
      put('plant.heliconia', '', row + (baseline ? 0 : 3), 0, 0, row * 1.91).scale.setScalar(.74)
      face(0, close ? .66 : 1.18, 1.35)
      break
    }
  }
  const distance = ([x, , z]: Light) => Math.hypot(camera.position.x - x, camera.position.z - z)
  stock.setLights({ ...NIGHT_PRINT.lighting, lamps: lights.sort((a, b) => distance(a) - distance(b)), time, viewport: [320, 180] })
  const done = marks(print, camera, lights, time)
  print.render(scene, camera)
  done()
  set.clear()
  for (const dispose of release) dispose()
  return canvas.toDataURL()
}

declare global { interface Window { doorShot: typeof photograph } }
window.doorShot = photograph
const originals = import.meta.glob<string>('../../../docs/art/looks/brochure/doors/*-before.png', { import: 'default' })
let index = Math.max(0, views.findIndex(v => v.name === params.get('view')))
let before = params.has('before')
async function show() {
  const v = views[index]!
  const load = originals['../../../docs/art/looks/brochure/doors/' + v.group + '-before.png']
  if (before && load) {
    const sheet = new Image()
    sheet.src = await load()
    await sheet.decode()
    if (views[index] !== v || !before) return
    control.getContext('2d')!.drawImage(sheet, 322 * v.col + 1, 182 * v.row + 1, 320, 180, 0, 0, 320, 180)
  } else photograph(index)
  canvas.style.display = before && load ? 'none' : 'block'
  control.style.display = before && load ? 'block' : 'none'
  document.title = (before ? 'Before' : 'Doors') + ' · ' + v.name
  window.__viewerReady = true
}
void show()
window.addEventListener('keydown', e => {
  if (e.repeat) return
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft')
    index = (index + (e.key === 'ArrowRight' ? 1 : -1) + views.length) % views.length
  else if (e.key.toLowerCase() === 'b') before = !before
  else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') seconds = Math.max(0, seconds + (e.key === 'ArrowUp' ? .25 : -.25))
  else return
  void show()
})
