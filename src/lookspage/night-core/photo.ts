import * as T from 'three'
import { assetSpec, type AssetName } from '../../contract/asset-names.ts'
import { getAsset } from '../../assets/registry.ts'
import { paper } from './paper.ts'
import {
  leverGrip,
  jobShapes,
  socket,
  socketVariant,
  jobInk,
  heavyShell,
  rifleRound,
  type JobShape,
  lookStock,
  worldLights,
  type Light,
} from '../../assets/looks/brochure/index.ts'
import { PLAYER } from '../../core/data/breach.ts'
import { NIGHT_PRINT as P } from '../../core/data/look.ts'
import { createNightPrint } from '../../game/scene/print.ts'
import { createMarks, tagged } from '../../game/scene/marks.ts'
import { sites, type Shot } from './views.ts'

const renderer = new T.WebGLRenderer({ preserveDrawingBuffer: true })
renderer.info.autoReset = false
const print = createNightPrint(renderer)
const marks = createMarks(print)
const stock = lookStock('breach')
const sky = stock.atmosphere()
const plate = document.createElement('canvas')
const clock = 0.5

// Count separate red runs across the photographed glass, before enlargement.
// The case is centred on the walk and the lens row sits 0.507 m above aim.
function checkLamps(c: CanvasRenderingContext2D, d: number, expected: number) {
  const scale = 90 / Math.tan(T.MathUtils.degToRad(P.fovDegrees / 2)) / d
  const radius = Math.round(scale * 0.67)
  const y = Math.floor(90 - scale * 0.507)
  const { data, width } = c.getImageData(c.canvas.width / 2 - radius, y - 2, 2 * radius, 4)
  let found = 0,
    lit = false
  for (let x = 0; x < width; x++) {
    let red = false
    for (let i = 4 * x; i < data.length; i += width * 4)
      if (data[i]! - Math.max(data[i + 1]!, data[i + 2]!) > 102) red = true
    if (red && !lit) found++
    lit = red
  }
  if (found !== expected) throw Error(`Expected ${expected} lamps at ${d} m and found ${found}`)
}

// Scan the middle of each row through the glass. A white station mark
// across the window here used to erase the second row on the 20 m walk.
function checkBrass(c: CanvasRenderingContext2D, d: number, expected: number) {
  const scale = 90 / Math.tan(T.MathUtils.degToRad(P.fovDegrees / 2)) / (d + 0.16)
  const radius = Math.round(scale * 1.7)
  let found = 0
  for (const offset of [0.43, -0.22]) {
    const y = Math.floor(90 + scale * offset)
    const { data } = c.getImageData(c.canvas.width / 2 - radius, y, 2 * radius, 1)
    let lit = false
    for (let i = 0; i < data.length; i += 4) {
      const gold = data[i]! > 115 && data[i + 1]! > 70 && data[i]! - data[i + 2]! > 75
      if (gold && !lit) found++
      lit = gold
    }
  }
  if (found !== expected) throw Error(`Expected ${expected} rounds at ${d} m and found ${found}`)
}

export function photograph({ site, d, n, torch, down, clip = 'idle', time = clock }: Shot, wide: boolean) {
  const width = wide ? 1440 : 320,
    height = wide ? 900 : 180
  print.fit(width, height)
  const camera = new T.PerspectiveCamera(P.fovDegrees, width / height, P.near, P.far)
  const scene = new T.Scene()
  scene.add(camera, sky)
  const lamps: Light[] = []
  const owned: { dispose(): void }[] = []
  function put(name: AssetName, x = 0, z = 0, pose = '', variant = 0, yaw = 0, y = 0) {
    const asset = getAsset(name, assetSpec(name).size, variant, 'breach')
    const o = asset.root
    o.position.set(x, y, z)
    o.rotation.y = yaw
    if (pose) asset.setPose(pose, time)
    if (name.startsWith('fp.')) camera.add(o)
    else scene.add(o)
    lamps.push(...worldLights(o))
    owned.push(asset)
    return o
  }
  put('ground.park')
  const map = site === 'map' || site === 'crossed'
  if (map) owned.push(paper(renderer, put('fp.map', 0, 0, 'idle', 0, 0, 0.1), site === 'crossed'))
  else put('fp.hands', 0, 0, clip, site === 'heavy' ? 1 : 0)
  const slots: (JobShape | null)[] = ['lab', 'station', 'yard', 'stegosaurus', 'diplodocus']
  for (let i = n; i < slots.length; i++) slots[i] = null
  let x = 0,
    z = 0.236,
    aim = 1.43,
    bearing = -0.105
  const road = (u: number, v: number) => put('ground.service-road', u, v, '', 37, 0, 0.01)
  switch (site) {
    case 'grip': {
      put('gate.keeper', -2.6, -2, 'closed')
      road(-2.6, 10)
      put('relay.box', 0, 0, 'dead', 12)
      const [u, v, w] = leverGrip(0)
      put('prop.keycap', u, w + 0.009, '', 0, 0, v - 0.104)
      break
    }
    case 'keys':
      put('gate.keeper', 0, 0.041, 'closed')
      road(0, 11)
      for (const [id, u] of [-0.76, -0.45, 0.123, 0.69].entries()) put('prop.keycap', u, 0.236, '', id, 0, 1.536)
      aim = 1.57
      break
    case 'door':
      put('building.strongpoint', 0, -9.95, n === 5 ? 'open' : 'closed', socketVariant(slots))
      put('ground.path', 0, 12, '', 5, 0, 0.014)
      x = d === 5 ? 3.31 : 1.03
      z = 0
      aim = d === 5 ? 1.87 : 3.15
      bearing = -0.096
      break
    case 'control':
    case 'wide': {
      const old = site === 'control'
      put('fp.rifle', 0, 0, 'idle')
      put('building.strongpoint', 4, -9.95, 'closed', old ? 323 : socketVariant(slots))
      put('station.security', -14, -2.016, 'staffed', old ? 0 : 116)
      put('relay.box', -9.52, 1.2, 'dead', old ? 0 : 14)
      put('ground.service-road', -14, -2.016, '', 16, 0, 0.014)
      put('ground.path', 4, 12, '', 5, 0, 0.022)
      for (const s of [-1, 1]) {
        put('plant.areca', s * 16, 1)
        put('plant.heliconia', s * 15, 3)
      }
      x = -2.03
      z = 0
      aim = 2.31
      bearing = 0
      break
    }
    case 'heavy':
      put('fp.heavy', 0, 0, clip)
      put('gate.keeper', -1, -5, 'closed')
      road(-1, 7)
      put('prop.lamp', -5, -1, 'on')
      aim = 1.17
      break
    case 'ink':
    case 'map':
    case 'crossed':
    case 'marks':
      put('ground.path', 0, 8, '', 5, 0, 0.01)
      put('plant.areca', 6, 6)
      put('fence.electric', -3, 0, 'dead')
      break
    case 'armoury':
    case 'rack':
      put('station.security', 0, 0, 'staffed', site === 'rack' ? 100 + n : n)
      put('ground.service-road', 0, 0, '', 16, 0, 0.01)
      road(0, 24)
      x = 0.85
      z = 2.016
      aim = 1.91
      bearing = -0.17
      break
    case 'front':
      put('gate.pen', -2.35, -15.5, 'open', 105)
      for (const s of [-1, 1]) put('fence.electric', -2.35 + s * 8, -15.5, 'dead')
      put('platform.viewing', -2.35, -3.5, '', 0, Math.PI, 0.01)
      for (const v of [-3.5, 20.5]) put('ground.path', -2.35, v, '', 5, 0, 0.01)
      break
    case 'back':
      put('gate.keeper', -2.6, -2, 'closed')
      road(-2.6, 10)
      bearing = -0.24
      break
    case 'yard':
      put('building.yard', 4.48, -13)
      road(4.48, 11)
      bearing = 0.28
      break
    case 'lab':
      put('building.lab', 2.4, -9)
      road(2.4, 10)
      bearing = 0.13
      break
    case 'station':
      put('station.security', 3.65, -3.1, 'staffed', 106)
      put('ground.service-road', 3.65, -3.1, '', 16, 0, 0.01)
      road(3.65, 20.9)
      bearing = 0.33
      break
  }
  if (sites.includes(site)) put('relay.box', 0, 0, down ? 'on' : 'dead', 10 + n)
  if (torch) lamps.push([0.92, 2.38, 2.11, 1.45, undefined, 'torch'])
  const ex = x + d * Math.sin(bearing),
    ez = z + d * Math.cos(bearing)
  camera.position.set(ex, PLAYER.eyeHeight, ez)
  camera.lookAt(x, aim, z)
  const dist = ([u, , v]: Light) => (u - ex) ** 2 + (v - ez) ** 2
  lamps.sort((a, b) => dist(a) - dist(b))
  marks.set(lamps.filter(tagged), camera, clock)
  stock.setLights({ lamps: lamps.slice(0, 16), time: clock, viewport: [print.viewport.x, 180], print: true })
  renderer.info.reset()
  print.render(scene, camera)
  const { triangles, calls } = renderer.info.render
  plate.width = width
  plate.height = height
  const ctx = plate.getContext('2d')!
  const proof = document.createElement('canvas')
  proof.width = print.viewport.x
  proof.height = 180
  const c = proof.getContext('2d')!
  c.drawImage(renderer.domElement, 0, 0)
  if (sites.includes(site)) checkLamps(c, d, n)
  if (site === 'rack') checkBrass(c, d, n)
  if (site === 'door') slots.forEach((s, i) => socket(c, s, 5 + 19 * i, 6))
  if (site === 'ink') {
    const x = proof.width / 2 - 127
    c.fillStyle = '#f4e9c8'
    c.fillRect(x - 2, 49, 258, 31)
    jobShapes.forEach((s, i) => {
      jobInk(c, s, x + 10 + 26 * i, 65, 16)
      socket(c, s, x + 1 + 26 * i, 92)
      socket(c, null, x + 1 + 26 * i, 115)
    })
  }
  if (site === 'marks') {
    for (let i = 0; i < 12; i++) rifleRound(c, proof.width / 2 - 45 + i * 7 + (i >> 2) * 3, 105, i < 6)
    heavyShell(c, proof.width / 2 + 52, 105)
  }
  ctx.imageSmoothingEnabled = false
  ctx.drawImage(proof, 0, 0, width, height)
  for (const asset of owned) asset.dispose()
  return { data: plate.toDataURL(), triangles, calls }
}
declare global {
  interface Window {
    nightCore: typeof photograph
  }
}
window.nightCore = photograph
