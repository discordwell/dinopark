import * as T from 'three'
import { assetSpec, type AssetName } from '../../contract/asset-names.ts'
import type { AssetInstance, Look } from '../../contract/assets.ts'
import { getAsset } from '../../assets/registry.ts'
import { batchCopies, lookStock, shadowPass, type Light } from '../../assets/looks/brochure/index.ts'

const params = new URLSearchParams(location.search)
const view = params.get('view') ?? 'set-pair'
const pair = view === 'set-pair', park = view === 'set-builder'
const subject = pair ? 'tunnel.glass' : view.split('-')[0]!
const tunnel = subject === 'tunnel.glass'
const hatch = subject === 'tunnel.keeper.hatch'
const broken = subject === 'fence.broken'
const relay = subject === 'relay.box'
const PI = Math.PI

type Point = [number, number]
type Fence = 'fence.wire' | 'fence.heavy' | 'fence.electric'
const mapTargets: Record<string, Point> = {
  set: [0, -3],
  'fence.wire': [6, -2],
  'fence.heavy': [6, -3],
  'ground.moat': [-7, -43],
  'fence.broken': [12, 0],
  'fence.light': [8, 7.4],
  'tunnel.glass': [4, -12],
  'tunnel.keeper.hatch': [-12, -12],
  'relay.box': [12, 12],
  'prop.sign.exhibit': [4.05, 12],
  'prop.sign.regulation': [18.85, 15.425],
}

function camera(night: boolean, aspect: number) {
  if (!night) {
    const w = (pair ? 38 : park ? 184 : 103) / 2
    const h = w / aspect
    const c = new T.OrthographicCamera(-w, w, h, -h, 1, 720)
    const [x, z] = mapTargets[subject]!
    const target = new T.Vector3(x, pair ? 2 : 1, z)
    c.position.copy(target).add(new T.Vector3(220, Math.sqrt(2 / 3) * 220, 220))
    c.lookAt(target)
    return c
  }
  const c = new T.PerspectiveCamera(pair ? 68 : 52, aspect, 0.09, 34)
  const eye = (x: number, z: number, tx: number, ty: number, tz: number) => {
    c.position.set(x, 1.64, z)
    c.lookAt(tx, ty, tz)
    return c
  }
  switch (subject) {
    case 'fence.wire': return eye(8.36, 4.54, 11.34, 1.06, 0)
    case 'fence.heavy': return eye(7.1, 5.83, 11.44, 2.21, 0)
    case 'ground.moat': return eye(17.82, -30.8, 22.5, 0.9, -27.1)
    case 'fence.broken': return eye(8.61, 6.7, 11.85, 1.75, 0.45)
    case 'fence.light': return eye(10.32, 10.44, 13.17, 1.07, 7.4)
    case 'tunnel.glass': return pair ? eye(8.4, -13.5, 3.6, 2.37, -10.11) : eye(8.6, -13.3, 1.5, 2.32, -10.5)
    case 'tunnel.keeper.hatch': return eye(-12.82, -6.9, -12.44, 1.52, -11.3)
    case 'relay.box': return view.endsWith('20m') ? eye(-8, 12, 12, 1.58, 12) : eye(13.46, 14.73, 12, 1.18, 12)
    case 'prop.sign.exhibit': return eye(4.39, 9.68, 4.05, 1.26, 12)
    case 'prop.sign.regulation': return eye(19.01, 17.42, 18.85, 1.58, 15.425)
    default: throw Error('Unknown view')
  }
}

function picture(look: Look) {
  const night = look === 'breach'
  const renderer = new T.WebGLRenderer({ antialias: !night, stencil: !night, preserveDrawingBuffer: true })
  if (night) renderer.domElement.className = 'night'
  document.body.append(renderer.domElement)
  const scene = new T.Scene()
  const shop = lookStock(look)
  if (night) scene.add(shop.atmosphere())
  const still: { key: string; asset: AssetInstance }[] = []
  const guests: AssetInstance[] = []
  const animals: AssetInstance[] = []
  const lamps: Light[] = []
  const make = (name: AssetName, variant = 0) => getAsset(name, assetSpec(name).size, variant, look)
  function place(name: AssetName, x: number, z: number, yaw = 0, variant = 0, clip = '') {
    const asset = make(name, variant)
    asset.root.position.set(x, 0, z)
    asset.root.rotation.y = yaw
    if (clip) asset.setPose(clip, 0)
    still.push({ key: name + '#' + variant + clip, asset })
    return asset.root
  }
  function path(x: number, z: number, mask: number) {
    place('ground.path', x, z, 0, mask).position.y = 0.021
  }
  function lamp(x: number, z: number, on = true) {
    place('prop.lamp', x, z, PI / 4, 0, on ? 'on' : 'dead')
    if (on) lamps.push([x, 6.07, z, 11])
  }
  function guest(x: number, z: number, yaw: number) {
    if (night) return
    const a = make('person.guest', guests.length % 4)
    a.root.position.set(x, 0.05, z)
    a.root.rotation.y = yaw
    a.root.scale.setScalar(park ? 1.9 : 1.43)
    guests.push(a)
  }
  function apex(x: number, z: number, yaw: number, scale: number) {
    const a = make('animal.apex')
    a.root.position.set(x, 0, z)
    a.root.rotation.y = yaw
    a.root.scale.setScalar(night ? 1 : scale)
    scene.add(a.root)
    animals.push(a)
  }
  function tree([x, z]: Point, i: number) {
    const scale = 0.94 + ((i * 3) % 7) * 0.096
    place(i % 3 ? 'plant.areca' : 'plant.sea-almond', x, z, i * 1.73, i % 4).scale.setScalar(scale)
    place(i % 4 ? 'plant.rosette' : 'plant.heliconia', x + 1, z + 0.92, i, i % 3)
  }
  function pen(x: number, z: number, cells: number, id: number, tier: Fence, glass = false, gap = false) {
    const r = cells * 12
    const ground = place('ground.pen', x, z, 0, id)
    ground.scale.set(r / 20, 1, r / 16)
    ground.position.y = 0.017
    for (let side = 0; side < 4; side++) {
      const angle = (side * PI) / 2
      for (let i = 0; i < 3 * cells; i++) {
        const u = 8 * i - r + 4
        const px = x + u * Math.cos(angle) + r * Math.sin(angle)
        const pz = z + r * Math.cos(angle) - u * Math.sin(angle)
        if (glass && side % 2 && Math.abs(pz + 12) < 1) continue
        if (!side && i === 1) {
          place('gate.pen', px, pz, angle, id, night && gap ? 'open' : 'closed')
          for (const dx of [-3.36, 3.36]) lamps.push([px + dx, 5.78, pz + 0.26, -6])
        } else if (gap && !side && i === (cells === 1 ? 2 : 4)) {
          place('fence.broken', px, pz)
          lamps.push([px + 3.72, 4.51, pz - 0.25, -5])
        } else {
          const quiet = night && tier === 'fence.heavy' && i !== 3
          place(tier, px, pz, angle, quiet ? 1 : 0, tier === 'fence.electric' ? (night ? 'dead' : 'on') : '')
          if (tier === 'fence.heavy') {
            place('ground.moat', px, pz, angle)
            if (night && subject === 'ground.moat') {
              for (const dx of [-2, 2]) lamps.push([
                px + dx * Math.cos(angle) - 1.56 * Math.sin(angle), 0.42,
                pz - dx * Math.sin(angle) - 1.56 * Math.cos(angle), 0.92,
              ])
            }
          }
        }
      }
    }
    if (glass) {
      for (let i = -20; i <= 20; i += 8) {
        place('tunnel.glass', i, -12, 0, i === 4 ? 0 : 1)
        for (const s of [-1, 1]) lamps.push([i + s * 3.43, 0.31, -12 + s * 2.06, -0.68])
        guest(i + 1.7, -11.32, PI / 2)
        guest(i - 1.17, -12.85, -PI / 2)
      }
      path(-12, -12, 10)
      path(12, -12, 10)
    }
  }

  place('ground.park', 0, 0)
  const glass = tunnel || park
  const heavy = subject === 'fence.heavy' || subject === 'ground.moat'
  const tier = heavy ? 'fence.heavy' : subject === 'fence.wire' ? 'fence.wire' : 'fence.electric'
  pen(0, -24, 2, 7, tier, glass, broken || (night && hatch))
  if (park) {
    pen(-60, -12, 1, 3, 'fence.wire', false, true)
    pen(60, -12, 1, 4, 'fence.heavy')
    apex(-63, -15, -0.68, 1.02)
    apex(59, -11, -0.94, 1.19)
    for (const x of [-60, 60]) {
      path(x, 12, x < 0 ? 3 : 9)
      lamp(x + 6, 17.4)
      for (let i = -2; i <= 11; i += 3) guest(x - Math.sign(x) * i, 11.6 + Math.sin(i), PI / 2)
    }
  }
  place('building.visitor-center', -24, 48, PI / 4)
  path(-12, 36, 5)
  path(-12, 60, 1)
  path(-12, 12, 15)
  const spur = broken || heavy || subject === 'fence.wire'
  path(12, 12, spur ? 27 : 26)
  if (spur) {
    guest(10.54, 5.3, broken ? 0 : PI)
    guest(13.43, 7.07, 0)
    guest(9.94, 10.27, PI)
  }
  for (const x of [-36, 36]) {
    path(x, 12, park ? 11 : x < 0 ? 3 : 9)
    path(x, -12, glass ? (x < 0 ? 7 : 13) : 5)
    path(x, -36, 5)
    path(x, -60, x < 0 ? 6 : 12)
    lamp(x + Math.sign(x) * 5.4, -17)
    lamp(x + Math.sign(x) * 5.4, -46)
  }
  path(-12, -60, 10)
  path(12, -60, 10)
  for (let i = 0; i < 34; i++) {
    const x = i * 2.11 - 35
    const d = i % 2 ? 1 : -1
    if (Math.abs(x - 12) > 3.1 && Math.abs(x - 4.05) > 2.8 && Math.abs(x - 18.85) > 2.9) guest(x, 12 + d * (0.61 + i * 0.74 % 1.91), d * PI / 2)
    if (i % 2 === 0) guest(34.63 + Math.sin(i), 7 - i * 1.95, i % 4 ? PI : 0)
    if (i % 3 === 0) guest(-35 - Math.cos(i), 4 - i * 1.64, i % 2 ? PI : 0)
    if (i < 15) guest(-11 + Math.sin(i) * 1.83, 17 + i * 2.86, i % 3 ? PI : 0)
  }
  if (!night) apex(glass ? 0 : -3, glass ? -25 : -17, -0.79, 1.56)
  else if (tunnel) apex(1.67, -3.91, PI - 0.33, 1)
  else if (subject === 'fence.wire') apex(15.44, -8.78, -0.8, 1)
  else if (hatch) apex(-18.11, -18.62, 0.21, 1)

  if (park || hatch) {
    const x = park ? -60 : -12
    place('tunnel.keeper.hatch', x, -12, 0, 0, night ? 'open' : 'closed')
    lamps.push([x, 2.03, -11.18, 1.54])
  }
  // Rail faces the habitat. Two short arms flank the 9.2 m central span.
  if (park || subject === 'fence.light' || relay || subject.startsWith('prop.')) {
    for (const x of [3.7, 12, 20.3]) {
      const w = x === 12 ? 9.2 : 7.4
      place('fence.light', x, 7.4, PI, x === 12 && subject === 'fence.light' ? 1 : 0).scale.x = w / 8
    }
  }
  if (relay || park) {
    place('relay.box', 12, 12, 0, 0, 'dead')
    lamps.push([12, 2.07, 11.925, -1.25])
  }
  if (subject === 'prop.sign.exhibit' || park) place('prop.sign.exhibit', 4.05, 12, PI)
  if (subject === 'prop.sign.regulation' || park) place('prop.sign.regulation', 18.85, 15.425)
  lamp(-20, 6.6)
  lamp(2, 17.4, !relay && subject !== 'prop.sign.exhibit')
  lamp(24, 17.4, !relay && subject !== 'prop.sign.regulation')
  if (spur) lamp(heavy ? 5.2 : 6.6, heavy ? 1.53 : 2.65)
  else lamp(22, 6.6, !relay && subject !== 'prop.sign.regulation')
  lamp(-5, 6.6, !relay && !glass)
  lamp(30.6, -4, !broken && subject !== 'fence.wire' && subject !== 'prop.sign.regulation')
  lamp(30.6, -30, subject !== 'prop.sign.regulation')
  if (glass) lamp(6.7, -6.6)
  const sites: Point[] = [
    [-19, -6], [-21, -25], [-16, -28], [-19, -36], [-13, -42], [7, -43.2], [18, -40],
    [19, -18], [glass ? -13 : 0, -6], [-29, -28], [-27, -42], [-26, -22], [-31, -4], [-22, 5],
    [29, -18], [27, -24], [26, -42], [30, -49], [45, -21], [45, -8],
    [-38, 22], [-30, 28], [-3, 22], [3, 30], [11, 27], [31, 30], [28, 21],
    [39, 24], [46, 18], [47, 29], [55, 19], [47, -36], [51, -42], [42, -49], [63, -31],
    [-19, -52], [9, -53], [22, -53], [6, -69], [15, -68], [32, -70],
    [-48, -34], [-59, -39], [-55, -48], [-68, -27], [-52, 24], [-65, 27],
    [-5, 53], [7, 46], [30, 44], [54, 33], [-53, 34], [-47, 58],
  ]
  sites.forEach(tree)
  if (!night && (park || relay || subject.startsWith('prop.'))) {
    // Give the small public fixtures a clear strip of pavement on either side.
    for (const x of [4, 12, 19]) {
      guest(x + 2.2, 9.93, -PI / 2)
      guest(x - 2.6, 11.28, PI / 2)
    }
  }
  for (const [x, z] of [[-13, -30], [8, -19], [glass ? 18 : 5, -6], [23, 22], [-21, 23], [1, 23], [44, 5]] as const)
    place('plant.heliconia', x, z, x, 1)
  for (let i = -31; i <= 31; i++) {
    if (Math.abs(i) % 9 < 6 && Math.abs(i + 12) > 5) {
      place('plant.rosette', i, 17.33, i, Math.abs(i % 4)).scale.setScalar(0.87)
      if (i < 0 || i > 22) place('plant.rosette', i, 6.56, i, 1).scale.setScalar(0.91)
    }
  }

  const eye = camera(night, 16 / 9).position
  const distance = ([x, y, z]: Light) => eye.distanceToSquared(new T.Vector3(x, y, z))
  lamps.sort((a, b) => distance(a) - distance(b))
  const bounds = new T.Box3()
  const visible = night ? still.filter(({ asset }) => bounds.setFromObject(asset.root).distanceToPoint(eye) < 34) : still
  const scenery = batchCopies(visible)
  const crowd = batchCopies(guests.map((asset) => ({ key: 'person.guest', asset })))
  scene.add(scenery.root, crowd.root)
  const shade = night ? undefined : shadowPass([scenery.root])
  const moving = night ? undefined : shadowPass([crowd.root, ...animals.map((a) => a.root)])
  if (shade && moving) scene.add(shade.mesh, moving.mesh)
  return (t: number) => {
    guests.forEach((a, i) => a.setPose('walk', t + i * 0.193))
    animals.forEach((a) => a.setPose(night ? 'idle' : 'walk', t))
    crowd.update()
    moving?.update()
    const w = innerWidth / (pair ? 2 : 1)
    const aspect = w / innerHeight
    renderer.setPixelRatio(night ? 1 : Math.min(devicePixelRatio, 1.5))
    renderer.setSize(night ? Math.round(180 * aspect) : w, night ? 180 : innerHeight, false)
    const size = renderer.getDrawingBufferSize(new T.Vector2())
    shop.setLights({ time: t, lamps, viewport: [size.x, size.y], sun: [-0.49, 0.55, 0.71], fog: [10, 34], eye: 0.72 })
    renderer.render(scene, camera(night, aspect))
    const { triangles, calls } = renderer.info.render
    return { triangles, calls, textureBytes: shop.bytes }
  }
}

const pictures = pair ? [picture('builder'), picture('breach')] : [picture(view.endsWith('-builder') ? 'builder' : 'breach')]
function frame(t: number) {
  const scene = { triangles: 0, calls: 0, textureBytes: 0 }
  for (const draw of pictures) {
    const stats = draw(t)
    scene.triangles += stats.triangles
    scene.calls += stats.calls
    scene.textureBytes += stats.textureBytes
  }
  Object.assign(window, { __stats: { ...scene, scene } })
}
let seconds = Number(params.get('t') ?? 1.14)
if (!Number.isFinite(seconds) || seconds < 0) throw Error('Expected a nonnegative time')
frame(seconds)
window.__viewerReady = true
addEventListener('resize', () => frame(seconds))
addEventListener('keydown', ({ key }) => {
  if (key === 'ArrowRight' || key === 'ArrowLeft')
    frame((seconds = Math.max(0, seconds + (key === 'ArrowRight' ? 0.1 : -0.1))))
})
