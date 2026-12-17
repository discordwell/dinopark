import * as T from 'three'
import { assetSpec, type AssetName } from '../../contract/asset-names.ts'
import type { AssetInstance, Look } from '../../contract/assets.ts'
import { PLAN_LOOK } from '../../core/data/planLook.ts'
import { getAsset } from '../../assets/registry.ts'
import { batchCopies, lookStock, shadowPass, type Light } from '../../assets/looks/brochure/index.ts'
import { buildingLights } from '../../assets/looks/brochure/buildings-stock.ts'
import { views, names, type Subject } from './views.ts'

const params = new URLSearchParams(location.search)
const view = params.get('view') ?? 'set-builder'
if (!views.includes(view)) throw Error('Unknown view')
const pair = view === 'set-pair',
  group = view === 'set-builder'
const subject = names.find((n) => view.startsWith(n + '-')) ?? 'building.bunker'
const lab = subject === 'building.lab',
  platform = subject.startsWith('platform.')
const flying = subject === 'vehicle.helicopter'
const PI = Math.PI,
  pad = 8.01
type Point = [number, number]

// Eye and aim in the same coordinates as the attraction.
// The last camera stands on the edge of the pad. The first look back at the
// command dome is from the tunnel mouth on the opposite side from the walk.
const walk: Record<Subject, { eye: Point; aim: [number, number, number] }> = {
  'building.lab': {
    eye: [7.1, 18.86],
    aim: [1.58, 3.14, 7],
  },
  'building.bunker': {
    eye: [-6.78, -17.71],
    aim: [0, 2.87, -3.97],
  },
  'station.security': {
    eye: [-3.25, 9.7],
    aim: [0, 1.92, 1],
  },
  'platform.viewing': {
    eye: [-1.71, 12.62],
    aim: [0, 3.08, 0],
  },
  'platform.deck': {
    eye: [-2.61, -10.27],
    aim: [0, 2.03, -0.81],
  },
  'building.strongpoint': {
    eye: [-6.34, 24.3],
    aim: [0, 4.42, 7.77],
  },
  'vehicle.helicopter': {
    eye: [-9.45, 1.2],
    aim: [0, 10.59, 0.21],
  },
}

function cameraFor(night: boolean, aspect: number) {
  if (night) {
    const camera = new T.PerspectiveCamera(pair ? 68 : 52, aspect, 0.09, 34)
    const { eye, aim } = walk[subject]
    camera.position.set(pair ? -3.81 : eye[0], 1.64 + (flying ? pad : 0), pair ? -20.1 : eye[1])
    camera.lookAt(...aim)
    return camera
  }
  const width = pair ? 38 : group ? 184 : 103
  const h = width / aspect
  const camera = new T.OrthographicCamera(-width / 2, width / 2, h / 2, -h / 2, 1, 720)
  const target = group
    ? new T.Vector3(0, 0, -6)
    : new T.Vector3(0, pair ? 1.8 : flying ? 5 : 2, platform ? -4 : 0)
  camera.position.copy(target).add(new T.Vector3(220, 220 * Math.sqrt(2 / 3), 220))
  camera.lookAt(target)
  return camera
}

function picture(look: Look) {
  const night = look === 'breach'
  const renderer = new T.WebGLRenderer({ antialias: !night, stencil: !night, preserveDrawingBuffer: true })
  const canvas = renderer.domElement
  if (night) canvas.className = 'night'
  document.body.append(canvas)
  const scene = new T.Scene(),
    shop = lookStock(look)
  if (night) scene.add(shop.atmosphere())
  const lamps: Light[] = []
  const still: { key: string; asset: AssetInstance }[] = []
  const people: AssetInstance[] = []
  const moving: { asset: AssetInstance; clip: string }[] = []
  const make = (name: AssetName, variant = 0) => getAsset(name, assetSpec(name).size, variant, look)
  function place(name: AssetName, x: number, z: number, variant = 0, angle = 0, scale = 1, clip = '') {
    const asset = make(name, variant)
    asset.root.position.set(x, 0, z)
    asset.root.rotation.y = angle
    asset.root.scale.setScalar(scale)
    if (clip) asset.setPose(clip, 0)
    still.push({ key: name + '#' + variant + clip, asset })
    return asset.root
  }
  function pavement(x: number, z: number, w: number, d: number) {
    const floor = place('ground.path', x, z)
    floor.position.y = 0.021
    floor.scale.set(w / 24, 1, d / 24)
  }
  function path(x: number, z: number, mask: number) {
    place('ground.path', x, z, mask + (night ? 16 : 0)).position.y = 0.021
  }
  function tree(x: number, z: number, i: number, scale = 1) {
    place(i % 4 === 0 || i % 4 === 3 ? 'plant.areca' : 'plant.sea-almond', x, z, i % 3, i * 0.82, scale)
    place('plant.rosette', x + 0.81, z + 0.33, i % 4, i, scale)
  }
  function garden(sites: Point[], size = 1) {
    sites.forEach(([x, z], i) => tree(x, z, i, size * (0.81 + ((i * 7) % 9) * 0.058)))
  }
  function bed(x: number, z: number, count: number, vertical = false) {
    for (let i = 0; i < count; i++)
      place('plant.rosette', x + (vertical ? 0 : i * 1.42), z + (vertical ? i * 1.42 : 0), i % 4, i, 1.04)
  }
  function lamp(x: number, z: number, on = !night) {
    place('prop.lamp', x, z, 0, PI / 4, 1, on ? 'on' : 'dead')
    if (on) lamps.push([x, 6.07, z, 11])
  }
  function guests(x: number, z: number, count: number, vertical = false, spacing = 2.37) {
    if (night) return
    for (let j = 0; j < count; j++) {
      const i = people.length
      const p = (j - (count - 1) / 2) * spacing + Math.sin(i * 4.08) * 0.68
      const lane = (i % 2 ? -1 : 1) * (0.59 + ((1.17 * i) % 1.68))
      const g = make('person.guest', i)
      g.root.position.set(x + (vertical ? lane : p), 0.032, z + (vertical ? p : lane))
      g.root.rotation.y = (vertical ? 0 : PI / 2) + (i % 3 ? PI : 0)
      g.root.scale.setScalar(group ? 1.9 : 1.43)
      people.push(g)
    }
  }
  function attraction(name: Subject, x = 0, z = 0, angle = 0) {
    const [w, , d] = assetSpec(name).size
    const cells = name === 'building.lab' ? 2 : 1
    const station = name === 'station.security'
    const scale = night
      ? 1
      : Math.max(1, (cells * 24 * PLAN_LOOK.buildingFill) / Math.max(w, d)) * (station ? 0.8 : 1)
    const clip =
      name === 'building.bunker'
        ? night
          ? 'breached'
          : 'closed'
        : name === 'building.strongpoint'
          ? night
            ? 'open'
            : 'closed'
          : ''
    const root = place(name, x + (station && !night ? 1.44 : 0), z, 0, angle, scale, clip)
    if (night) lamps.push(...buildingLights(name, root, clip))
    if (name === 'building.strongpoint' && (flying || group)) {
      const asset = make('vehicle.helicopter')
      asset.root.position.set(x, pad * scale, z)
      asset.root.scale.setScalar(scale)
      moving.push({ asset, clip: night ? 'takeoff' : 'idle' })
    }
    if (!night && name.startsWith('platform.')) {
      const xs =
        name === 'platform.deck'
          ? [-4.61, -3.28, -2.11, -0.91, 0.33, 1.43, 2.54, 3.69, 4.75]
          : [-4.9, -2.94, -1.78, 1.79, 2.83, 4.82]
      for (const u of xs) {
        const g = make('person.guest', people.length)
        const deck = name === 'platform.deck'
        const dz = deck ? (u < -3 ? -0.29 : u < 1.3 ? 1.14 : 0.16) : 0.74
        g.root.position.set(
          x + scale * (Math.cos(angle) * u + Math.sin(angle) * dz),
          scale * (deck ? 2.69 : 2.83),
          z + scale * (Math.cos(angle) * dz - Math.sin(angle) * u),
        )
        g.root.rotation.y = angle
        g.root.scale.setScalar(1.43)
        people.push(g)
      }
    }
  }
  function pen(x: number, z: number, cells: number, id: number) {
    const r = 12 * cells
    const ground = place('ground.pen', x, z, id)
    ground.position.y = 0.017
    ground.scale.set(r / 20, 1, r / 16)
    for (let side = 0; side < 4; side++) {
      const a = (side * PI) / 2
      for (let j = 0; j < 3 * cells; j++) {
        const u = -r + 4 + j * 8,
          gate = side === 0 && j === 1
        place(
          gate ? 'gate.pen' : 'fence.electric',
          x + Math.sin(a) * r + Math.cos(a) * u,
          z + Math.cos(a) * r - Math.sin(a) * u,
          gate ? id : 0,
          a,
          1,
          gate ? (night ? 'open' : 'closed') : night ? 'dead' : 'on',
        )
      }
    }
    if (!night) {
      const animal = make('animal.apex')
      animal.root.position.set(x - 2, 0, z + 3)
      animal.root.rotation.y = 1.24
      animal.root.scale.setScalar(cells === 1 ? 1.12 : 1.48)
      moving.push({ asset: animal, clip: 'walk' })
    }
    for (const s of [-1, 1]) tree(x + s * (r - 5), z - r + 5, s + 3)
  }

  place('ground.park', 0, 0)
  if (group) {
    place('building.visitor-center', -48, 24)
    attraction('building.lab', 24, -48)
    attraction('building.bunker', 12, 12)
    attraction('building.strongpoint', 60, -12)
    attraction('station.security', 60, 36)
    pen(-48, -48, 2, 7)
    attraction('platform.deck', -60, -12, Math.atan2(12, -36))
    attraction('platform.viewing', -36, -12, Math.atan2(-12, -36))
    for (let x = -84; x <= 84; x += 24) {
      path(x, 60, x === -84 ? 3 : x === 84 ? 9 : x === -12 || x === 36 || x === 60 ? 11 : 10)
      if (x <= 36)
        path(x, -12, x === -84 ? 6 : x === -12 ? 14 : x === 12 || x === -60 ? 11 : x === 36 ? 12 : 10)
      if (x !== -12 && x !== 36 && x !== 60) lamp(x, 54.8)
    }
    for (const z of [12, 36]) {
      path(-84, z, 5)
      path(-12, z, z === 36 ? 7 : 5)
      path(36, z, z === 36 ? 13 : 7)
      path(84, z, z === 12 ? 13 : 5)
    }
    path(12, 36, 11)
    path(60, 12, 11)
    path(84, -12, 5)
    path(84, -36, 12)
    path(60, -36, 6)
    pavement(-48, 47, 9, 18)
    pavement(12, -28, 8, 8.2)
    pavement(12, 23, 8, 2.4)
    pavement(60, 0, 8, 4)
    pavement(60, 45, 8, 6.4)
    for (const x of [-84, -12, 36, 84]) guests(x, 19, 10, true, 6)
    guests(5, -12, 10, false, 5.9)
    guests(-48, 48, 5, true, 2.73)
    guests(12, 36, 7)
    guests(60, 12, 8)
    guests(-3, 60, 28, false, 5.7)
    garden(
      [
        [-77, -58],
        [-82, -39],
        [-68, -36],
        [-63, -61],
        [-49, -62],
        [-35, -58],
        [-28, -49],
        [-21, -50],
        [-12, -55],
        [-7, -39],
        [-6, -28],
        [0, -68],
        [34, -29],
        [51, -55],
        [61, -49],
        [76, -42],
        [73, -28],
        [70, 24],
        [46, 24],
        [75, 36],
        [74, 50],
        [90, 35],
        [28, 14],
        [28, 24],
        [-1, 28],
        [-3, 23],
        [1, 4],
        [-27, 10],
        [-46, 6],
        [-67, 12],
        [-68, 34],
        [-62, 44],
        [-34, 44],
        [-24, 37],
      ],
      1.38,
    )
    for (const x of [-72, -38, 4, 41]) bed(x, 54.1, 11)
    for (const x of [-28, 1, 19]) bed(x, -6.8, 8)
    for (const x of [-22, 4, 19]) lamp(x, -6.63)
    for (const x of [5, 19]) lamp(x, 29.7)
    for (const x of [53, 68]) lamp(x, 17.54)
    bed(-69, 51.62, 12)
    bed(-42, 51.62, 11)
    bed(41, 17.54, 8)
  } else if (platform) {
    pen(-12, -36, 2, 12)
    attraction(subject, 0, 0, Math.atan2(-12, -36))
    for (let x = -72; x <= 72; x += 24) {
      path(x, 0, x === -24 ? 11 : x === 48 ? 14 : 10)
      lamp(x + 12, 6.63, night && x === 0 && subject === 'platform.viewing')
      if (x !== 0) bed(x - 9, 5.32, 8)
    }
    if (night) {
      // One fallen visitor beside the pack's feeding site.
      const guest = make('person.guest', 2)
      guest.root.position.set(
        subject === 'platform.deck' ? -2.19 : -1.91,
        0.034,
        subject === 'platform.deck' ? -3.27 : 3.65,
      )
      guest.root.rotation.y = 1.16
      guest.setPose('death', 3)
      people.push(guest)
    } else {
      guests(-24, 0, 13)
      guests(26, 0, 14)
      path(48, 24, 5)
      path(48, 48, 5)
      garden(
        [
          [-44, -24],
          [-39, -12],
          [-34, -8],
          [21, -19],
          [23, -9],
          [31, -8],
          [42, -7],
          [43, -18],
          [-40, 17],
          [-28, 11],
          [-24, 17],
          [-14, 27],
          [-11, 19],
          [-4, 25],
          [6, 17],
          [14, 24],
          [21, 10],
          [25, 18],
          [36, 13],
          [36, 21],
          [13, 36],
          [3, 42],
          [-23, 41],
        ],
        1.07,
      )
      for (const x of [-12, 5]) bed(x, 6, 6)
      place('plant.heliconia', 16, 14, 2)
      place('plant.heliconia', -17, 10, 2)
    }
  } else {
    attraction(flying ? 'building.strongpoint' : subject)
    const station = subject === 'station.security',
      bunker = subject === 'building.bunker'
    const street = lab ? 36 : 24
    const stop = night ? (lab ? 11.8 : station ? 2.4 : bunker ? 7.9 : 9.9) : lab ? 16 : station ? 6 : 10
    pavement(0, (street - 4 + stop) / 2, lab ? 9 : 8, street - 4 - stop)
    if (bunker) pavement(0, -16, 8, 16)
    if (lab) pavement(0, -21, 8, 22)
    for (let j = lab ? -2 : -1; j <= 1; j++) {
      const x = j * 24 + (lab ? 12 : 0)
      path(x, street, !j && !lab ? 11 : x === -street ? (lab ? 3 : 11) : x === street ? 9 : 10)
      path(x, -street, !j && bunker ? 14 : x === -street ? 6 : x === street ? 12 : 10)
      if (Math.abs(x) > 13 || !night) lamp(x + 6, street + 5.39)
    }
    for (const s of [-1, 1]) {
      for (let z = -street + 24; z < street; z += 24) path(street * s, z, 5)
      if (!night) {
        bed(s * 5.39, stop + 1.35, lab ? 10 : 6, true)
        bed(s * street + 5.54, -12, 8, true)
        guests(s * street, 0, lab ? 18 : 12, true, 3.41)
      }
      lamp(s * (lab ? 10.8 : station ? 7.2 : 8.21), stop + 3.1, night && s === -1 && (station || lab))
    }
    if (night) {
      if (bunker) lamp(-11.61, -9.62, true)
      if (lab) lamp(12.31, 8.25, true)
      if (!lab)
        garden([
          [-16, 15],
          [-15, 6],
          [15, 11],
          [16, -8],
          [13, -13],
          [-15, -14],
          [-19, 10],
        ])
      else
        garden([
          [-18, 6],
          [-19, 10],
          [18, 10],
          [21, -3],
        ])
    } else {
      guests(0, street, lab ? 26 : 16)
      guests(0, -street, lab ? 22 : 13)
      guests(0, (street - 4 + stop) / 2, lab ? 7 : 4, true, 2.05)
      if (!lab) {
        pen(-48, 0, 1, 7)
        path(-48, 24, 3)
        guests(-39, 24, 5)
      }
      const g = lab ? 25 : 14
      garden([
        [-g, -g],
        [-g, -g + 6],
        [-g - 3, -2],
        [-g, 5],
        [-g + 1, 13],
        [-g - 5, 16],
        [g, -g],
        [g - 1, -g + 6],
        [g + 4, 1],
        [g + 3, 6],
        [g + 3, 12],
        [g + 1, 17],
        [-7, -g],
        [6, -g - 2],
        [-32, -24],
        [-29, -12],
        [5, -street - 9],
        [-5, -street - 11],
        [24, -street - 9],
        [-18, -street - 12],
        [33, -25],
        [39, -18],
        [34, -9],
        [32, 5],
        [36, 12],
        [41, 19],
        [-29, 5],
        [-41, 15],
        [-32, 17],
        [-27, 43],
        [-17, 31],
        [-11, 43],
        [3, street + 8],
        [11, street + 8],
        [22, street + 8],
        [26, street + 13],
        [31, street + 8],
      ])
      if (station) {
        bed(-10.52, 7.42, 5)
        bed(6.42, -8.48, 6)
        guests(-2.37, 10, 4, true, 1.48)
      }
      for (const s of [-1, 1]) {
        place('plant.heliconia', s * (g + 1), 9, 1)
        place('plant.heliconia', s * 9, -g - 3, 2)
      }
    }
  }

  const b = new T.Box3(),
    eye = cameraFor(night, 16 / 9).position
  const visible = ({ asset }: { asset: AssetInstance }) =>
    !night || b.setFromObject(asset.root).distanceToPoint(eye) < 34
  const scenery = batchCopies(still.filter(visible))
  scene.add(scenery.root)
  const crowd = batchCopies(people.map((asset) => ({ key: 'person.guest', asset })).filter(visible))
  scene.add(crowd.root)
  for (const { asset } of moving) scene.add(asset.root)
  const shadows = night ? undefined : shadowPass([scenery.root])
  const walkers = night ? undefined : shadowPass([crowd.root, ...moving.map(({ asset }) => asset.root)])
  if (shadows && walkers) scene.add(shadows.mesh, walkers.mesh)
  const distance = ([x, y, z]: Light) => eye.distanceToSquared(new T.Vector3(x, y, z))
  return (t: number) => {
    if (!night)
      people.forEach((guest, i) => guest.setPose(guest.root.position.y > 0.1 ? 'idle' : 'walk', t + i * 0.13))
    crowd.update()
    for (const { asset, clip } of moving) asset.setPose(clip, t)
    const sources = [...lamps]
    if (night && flying)
      sources.push(...buildingLights('vehicle.helicopter', moving[0]!.asset.root, 'takeoff'))
    sources.sort((a, b) => distance(a) - distance(b))
    walkers?.update()
    const w = innerWidth / (pair ? 2 : 1),
      h = innerHeight
    renderer.setPixelRatio(night ? 1 : Math.min(devicePixelRatio, 1.5))
    renderer.setSize(night ? Math.round((180 * w) / h) : w, night ? 180 : h, false)
    const size = renderer.getDrawingBufferSize(new T.Vector2())
    shop.setLights({
      sun: [-0.49, 0.55, 0.71],
      time: t,
      eye: 0.72,
      lamps: sources,
      fog: [10, 34],
      viewport: [size.x, size.y],
    })
    renderer.render(scene, cameraFor(night, w / h))
    const { triangles, calls } = renderer.info.render
    return { triangles, calls, textureBytes: shop.bytes }
  }
}

const scenes = pair
  ? [picture('builder'), picture('breach')]
  : [picture(view.endsWith('-breach') ? 'breach' : 'builder')]
function frame(t: number) {
  const scene = { triangles: 0, calls: 0, textureBytes: 0 }
  for (const draw of scenes) {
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
