import * as T from 'three'
import { assetSpec, type AssetName } from '../../contract/asset-names.ts'
import type { AssetInstance, Look } from '../../contract/assets.ts'
import { PLAN_LOOK } from '../../core/data/planLook.ts'
import { getAsset } from '../../assets/registry.ts'
import { batchCopies, worldLights, lookStock, shadowPass, type Light } from '../../assets/looks/brochure/index.ts'
import { names, views, type Subject } from './views.ts'

const params = new URLSearchParams(location.search)
const view = params.get('view') ?? 'river-far'
if (!views.includes(view)) throw Error('Unknown view')
const pair = view === 'set-pair',
  group = view === 'set-builder' || view === 'river-far'
const subject = names.find((n) => view.startsWith(n + '-')) ?? (pair ? 'prop.jeep' : 'ground.water')
const PI = Math.PI
type Pair = [number, number]
type Point = [number, number, number]

// Eye XZ, aim XYZ, width of the detail impression. Camera height stays
// 1.64 m above the surface, even for a dropped object.
const shots: Record<Subject, [Pair, Point, number]> = {
  'ground.water': [[2.94, 12.41], [0.93, 0.1, 5.31], 30],
  'ground.ridge': [[3.19, 16.18], [-2, 2.06, 10], 32],
  'ground.forest': [[0.84, 11.27], [-0.96, 0.28, 7.05], 27],
  'ground.service-road': [[-0.51, 6.77], [-1.66, 0.23, -0.35], 24],
  'prop.bench': [[1.1, 2.04], [0, 0.56, 0], 3.87],
  'prop.crate': [[1.56, 2.43], [0, 0.984, 0], 6.31],
  'prop.jeep': [[4.29, 3.34], [0, 1.08, 0], 8.07],
  'prop.carcass': [[-1.95, 2.956], [0, 0.285, 0], 5.32],
  'prop.debris': [[0.97, 3.12], [0, 0.44, 0], 5.86],
  'prop.radio': [[1.77, 0.639], [1.5, 1.18, 0], 0.83],
  'prop.flare': [[0.54, 0.17], [0, 0.034, 0], 0.596],
  'station.ammo': [[-0.74, 1.73], [0, 0.557, 0], 2.96],
  'tunnel.keeper': [[-3.39, 0.51], [5, 1.66, -0.22], 16],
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
  const [at, aim, detail] = shots[subject]
  const eye = new T.Vector3(at[0], 1.64, at[1])
  const target = new T.Vector3(...aim)
  if (view === 'river-night') {
    eye.set(-1.04, 1.64, 12.09)
    target.set(0.51, 0.49, 3.8)
  }
  if (pair) {
    eye.set(3.87, 1.64, 3.54)
  }
  const focus = new T.Vector3()
  const lamps: Light[] = []
  const still: { key: string; asset: AssetInstance }[] = [],
    people: AssetInstance[] = [],
    moving: { asset: AssetInstance; clip: string }[] = []
  function place(name: AssetName, x: number, z: number, angle = 0, variant = 0, scale = 1, y = 0, clip = '') {
    const asset = getAsset(name, assetSpec(name).size, variant, look)
    const root = asset.root
    root.position.set(x, y, z)
    root.rotation.y = angle
    root.scale.setScalar(scale)
    if (clip) asset.setPose(clip, 1.14)
    if (name === 'person.guest') people.push(asset)
    else if (name === 'prop.flare' || name === 'animal.apex') moving.push({ asset, clip })
    else still.push({ asset, key: name + '#' + variant + '#' + clip })
    if (night && (name.startsWith('building.') || name.startsWith('platform.') ||
        name === 'station.security' || name === 'prop.jeep' || name === 'tunnel.keeper'))
      lamps.push(...worldLights(root))
    return root
  }
  function lamp(x: number, z: number, on = true) {
    const post = place('prop.lamp', x, z, PI / 4, 0, 1, 0, on ? 'on' : 'dead')
    lamps.push(...worldLights(post))
  }
  function tree(x: number, z: number, i: number, size = 1) {
    place(i % 4 === 0 ? 'plant.areca' : 'plant.sea-almond', x, z, i * 1.15, i % 3, size)
    place('plant.rosette', x + 0.98, z, i, i % 4)
  }
  function garden(points: Pair[]) {
    points.forEach(([x, z], i) => tree(x, z, i, 0.85 + ((i * 7) % 11) * 0.053))
  }
  function bed(x: number, z: number, n: number) {
    for (let i = 0; i < n; i++) place('plant.rosette', x + i * 1.47, z, i, i % 4, 0.87)
  }
  function forest(x: number, z: number, i: number) {
    place('ground.forest', x, z, 0, i % 4, 1, 0.01)
    for (const [j, [u, v]] of (
      [
        [6, -7],
        [-6, 1],
        [-3, -8],
        [8, 2],
        [-6, 8],
        [1, -2],
      ] as Pair[]
    ).entries()) {
      tree(x + u + Math.sin(i + j), z + v, i + j, 1.22 + ((i + j) % 3) * 0.112)
    }
    for (let j = 0; j < 5; j++) {
      const u = x + 8 * Math.sin(j * 4 + i),
        v = z + 6 * Math.cos(j * 3.77 + i)
      place(j === 3 ? 'plant.heliconia' : 'plant.rosette', u, v, j, j % 3, 1.14)
    }
  }
  function guests(x: number, z: number, n: number, vertical = false, gap = 2.97) {
    if (night) return
    for (let j = 0; j < n; j++) {
      const i = people.length
      const along = (j - (n - 1) / 2) * gap + 0.59 * Math.sin(i * 3.822)
      const cross = (i % 2 ? 1 : -1) * (0.49 + ((i * 1.37) % 1.72))
      place(
        'person.guest',
        x + (vertical ? cross : along),
        z + (vertical ? along : cross),
        (vertical ? 0 : PI / 2) + (i % 3 ? PI : 0),
        i % 4,
        group ? 1.9 : 1.43,
        0.032,
        'walk',
      )
    }
  }
  function strip(x: number, z: number, w: number, d: number, road = false) {
    place(road ? 'ground.service-road' : 'ground.path', x, z, 0, 0, 1, road ? 0.018 : 0.021).scale.set(
      w / 24,
      1,
      d / 24,
    )
  }
  function path(x: number, z: number, mask: number) {
    place('ground.path', x, z, 0, mask, 1, 0.021)
  }
  function terrain(name: 'ground.water' | 'ground.ridge', tiles: Pair[]) {
    const has = (x: number, z: number) => tiles.some(([u, v]) => x === u && z === v)
    tiles.forEach(([x, z], i) => {
      const mask =
        (has(x, z - 24) ? 1 : 0) +
        (has(x + 24, z) ? 2 : 0) +
        (has(x, z + 24) ? 4 : 0) +
        (has(x - 24, z) ? 8 : 0)
      place(name, x, z, 0, mask + 16 * (i % 5), 1, night ? 0 : 0.01)
    })
  }
  function pen(x: number, z: number, id = 7) {
    place('ground.pen', x, z, 0, id, 1, 0.017).scale.set(24 / 40, 1, 24 / 32)
    for (let i = 0; i < 4; i++) {
      const angle = (i * PI) / 2
      for (const u of [-8, 0, 8]) {
        const gate = !i && !u
        place(
          gate ? 'gate.pen' : 'fence.electric',
          x + 12 * Math.sin(angle) + u * Math.cos(angle),
          z + 12 * Math.cos(angle) - u * Math.sin(angle),
          angle,
          gate ? id : 0,
          1,
          0,
          gate ? 'closed' : 'on',
        )
      }
    }
    place('animal.apex', x - 2, z - 1, 1.71, 0, 1, 0, 'walk')
    tree(x - 8, z - 6, 0)
  }
  function jeep(x: number, z: number, scale = 1) {
    place('prop.jeep', x, z, 0, 0, scale, 0.029, night ? 'wreck' : 'idle')
  }
  function rubble(x: number, z: number) {
    place('prop.debris', x, z, 0, 0, 1, 0.024)
    place('prop.radio', x + 1.5, z, 0, 0, 1, 1.024)
  }
  function tunnel(x: number, z: number, count: number) {
    for (let j = 0; j < count; j++) {
      const u = x + 8 * j
      place('tunnel.keeper', u, z, 0, j % 3, 1, night ? 0 : -1)
    }
  }
  const stationScale = (24 * PLAN_LOOK.buildingFill * 0.8) / assetSpec('station.security').size[0]
  place('ground.park', 0, 0)
  if (group) {
    if (view === 'river-far') {
      terrain('ground.water', [
        [-96, 24],
        [-72, 24],
        [-48, 24],
        [-48, 0],
        [-48, -24],
        [-24, -24],
        [0, -24],
        [0, -48],
        [24, -48],
        [48, -48],
        [72, -48],
        [96, -48],
        [48, 48],
      ])
      terrain('ground.ridge', [
        [24, -72],
        [48, -72],
        [72, -72],
        [96, -72],
      ])
      for (let i = 0; i < 6; i++) forest(-96 + (i % 2) * 24, -48 + Math.floor(i / 2) * 24, i)
    } else {
      terrain('ground.ridge', [
        [-48, 0],
        [-48, -24],
        [-24, -24],
        [0, -24],
      ])
      terrain('ground.water', [
        [-24, 96],
        [0, 96],
        [24, 96],
        [48, 96],
        [48, 72],
        [72, 72],
        [72, 48],
        [96, 48],
      ])
      place('platform.viewing', -18, -21, 0, 0, 1, 6)
      for (let i = 0; i < 3; i++) forest(i * 24 - 24, -48, i)
      forest(-48, 24, 3)
      place('building.lab', 55, -47)
      strip(55, -30, 8, 12, true)
      pen(-72, 0, 12)
      garden([
        [-64, 23],
        [-77, 15],
        [50, 54],
        [56, 56],
        [63, 87],
        [32, 77],
        [10, 80],
        [7, 79],
        [16, 81],
        [-52, 98],
        [6, -10],
        [37, -36],
        [81, -36],
        [88, -26],
        [85, -4],
      ])
    }
    place('building.visitor-center', -12, 36)
    place('station.security', 49.44, 0, 0, 0, stationScale)
    jeep(40.12, 8, stationScale)
    strip(48, 24, 24, 24, true)
    strip(45, 9, 14, 6, true)
    strip(32, 24, 8, 8, true)
    strip(34, 0, 12, 8)
    place('station.ammo', 47.32, 6.77, PI / 2, 0, 1, 0.031, 'closed')
    for (const x of [52, 54, 56]) place('prop.crate', x, 13, 0, 0, 1, 0.034)
    path(24, 0, 15)
    path(0, 0, 10)
    path(-24, 0, 2)
    path(24, 24, 7)
    path(24, 48, 5)
    path(24, 72, 9)
    path(0, 72, 10)
    path(-24, 72, 10)
    path(-48, 72, 3)
    path(-48, 48, 4)
    strip(-12, 58.25, 8, 19.5)
    pen(24, -24)
    place('prop.carcass', 30, -19, 0, 0, 1, 0.035)
    tunnel(40, -24, 5)
    place('tunnel.keeper.hatch', 80, -24, 0, 0, 1, 0, 'closed')
    place('building.bunker', 72, 24, 0, 0, 1, 0, 'closed')
    rubble(72, 33)
    place('prop.flare', 46, 27, PI / 2, 0, 1, 0.038, 'burn')
    for (const x of [-39, -16, 6, 16]) {
      lamp(x, 66.2)
      place('prop.bench', x + 2, 67.4)
      if (x !== -16) bed(x - 4, 64.69, 6)
    }
    for (let j = -1; j <= 2; j++) {
      lamp(18.4, j * 16 + 17)
      bed(j * 8 - 22, -5.51, 5)
    }
    guests(-12, 72, 24)
    guests(24, 34, 19, true)
    guests(1, 0, 14)
    garden([
      [-42, 45],
      [-52, 50],
      [-40, 57],
      [-46, 61],
      [-39, 76],
      [-33, 80],
      [-28, 49],
      [-30, 19],
      [9, 48],
      [12, 41],
      [8, 18],
      [13, 23],
      [-27, 10],
      [-27, -10],
      [-31, -7],
      [33, 52],
      [34, 46],
      view === 'river-far' ? [61, 43] : [55, 46],
      [59, 52],
      [32, 67],
      [77, 10],
      [83, 6],
      [62, 8],
      [60, 5],
      [55, -12],
      [-36, -44],
      [-28, -49],
      [-17, -55],
      [-28, -63],
      [-10, -75],
      [5, -67],
    ])
    if (view === 'river-far') focus.set(3, 0, -2)
    else focus.set(13, 0, 14)
  } else if (subject === 'ground.water' || subject === 'ground.ridge' || subject === 'ground.forest') {
    if (subject === 'ground.water')
      terrain(subject, [
        [-48, 0],
        [-24, 0],
        [0, 0],
        [24, 0],
        [24, -24],
        [24, -48],
        [-24, -48],
      ])
    if (subject === 'ground.ridge') {
      terrain(subject, [
        [-48, 0],
        [-24, 0],
        [0, 0],
        [24, 0],
      ])
      place('platform.viewing', -23, 0, 0, 0, 1, 6)
    }
    if (subject === 'ground.forest') {
      forest(0, 0, 0)
      forest(-24, 0, 1)
      forest(0, -24, 2)
    }
    focus.set(0, subject === 'ground.ridge' ? 3 : 0, 0)
    for (let j = -2; j <= 2; j++) {
      path(j * 24, 24, j === 0 ? 11 : 10)
      if (j) lamp(j * 24 + 5, 18.51, !night)
    }
    strip(0, 16, 8, 8)
    lamp(-4.9, subject === 'ground.ridge' ? 14.4 : 12.37)
    if (!night || subject !== 'ground.ridge') lamp(4.9, 12.37, !night || subject === 'ground.water')
    if (subject === 'ground.water') {
      lamp(-4, -11.86)
      lamp(11, -11.87)
      if (night) {
        const gate = place('gate.pen', 4.34, -12.3, 0, 7, 1, 0, 'open')
        lamps.push(...worldLights(gate).slice(0, 2))
      }
    }
    guests(0, 24, 28)
    guests(0, 16, 3, true, 1.97)
    for (let j = -2; j < 2; j++) bed(j * 16 + 6, 14, 6)
    garden([
      [-34, -15],
      [-30, -18],
      [-17, -13],
      [-8, -19],
      [-6, -13],
      [-2, -17],
      [10, -17],
      [11, -22],
      [-19, 16],
      [-23, 17],
      [19, 15],
      [26, 18],
      [16, 32],
      [-10, 38],
      [-25, 31],
      [-18, 35],
      [4, 34],
      [39, 11],
      [36, 3],
    ])
    if (!night && subject !== 'ground.forest') pen(-12, -36)
  } else if (subject === 'tunnel.keeper' && night) {
    tunnel(0, 0, 5)
  } else if (subject === 'prop.bench' || subject === 'prop.carcass' || subject === 'prop.flare') {
    strip(0, 3.29, 144, 8)
    if (subject === 'prop.bench') {
      for (const x of [-24, -12, 0, 12, 24]) place('prop.bench', x, 0, 0, 0, 1, 0.028)
      bed(-6, -2.96, 9)
    }
    if (subject === 'prop.flare') {
      const flare = place('prop.flare', 0, 0, 0, 0, 1, 0.021, 'burn')
      for (const light of worldLights(flare)) {
        light[1] -= flare.position.y // The proof meters the pool from grade.
        lamps.push(light)
      }
    }
    if (subject === 'prop.carcass') {
      place('prop.carcass', 0, 0, -0.26, 0, 1, 0.032)
      place('platform.deck', -3, -4.43, 0)
      strip(0, -2.14, 9, 4)
    }
    lamp(-8.47, -1.36, !night)
    lamp(10, -1.03, !night)
    for (const s of [-1, 1]) {
      guests(19 * s, 4, 10)
      pen(s * 24, -24, s > 0 ? 12 : 7)
      lamp(s * 26, 9.43, !night)
      bed(s * 21, 9, 8)
    }
    guests(-4.97, 4.13, 2)
    garden([
      [-11, -3],
      [-13, -6],
      [-9, -12],
      [10, -8],
      [12, -3],
      [20, -5],
      [25, -8],
      [4, 16],
      [-5, 24],
      [-18, 18],
      [-23, 13],
      [12, 14],
      [17, 17],
      [32, 12],
      [37, 21],
      [-22, 24],
      [-27, 22],
      [2, 28],
      [-32, 14],
    ])
  } else if (subject === 'prop.radio' || subject === 'prop.debris') {
    strip(0, 8, 12, 24)
    place('building.bunker', 0, -11.7, PI, 0, 1, 0, night ? 'breached' : 'closed')
    rubble(0, 0)
    focus.set(...aim)
    lamp(-6.87, 4.13, !night)
    lamp(7.84, 12.4, !night)
    for (let j = -2; j <= 2; j++) path(j * 24, 24, j ? 10 : 11)
    guests(0, 24, 26)
    guests(0, 10, 4, true)
    garden([
      [-17, -17],
      [-16, -6],
      [-13, 1],
      [-15, 10],
      [18, 6],
      [16, 3],
      [12, -4],
      [13, -16],
      [16, -18],
      [9, 16],
      [-11, 15],
      [24, 11],
      [-22, 7],
      [-29, -8],
      [-28, 14],
      [25, -9],
      [23, -13],
      [33, 10],
      [31, 4],
      [19, 31],
      [-13, 33],
    ])
    bed(-9, 8, 2)
    bed(8, 9, 3)
  } else {
    const road = subject === 'ground.service-road'
    const ammo = subject === 'station.ammo'
    const tunnelView = subject === 'tunnel.keeper'
    const jeepView = subject === 'prop.jeep'
    const x = jeepView ? 9.6 : ammo ? (night ? 0 : 6.72) : 0
    const z = jeepView ? -9.6 : ammo ? (night ? 0.58 : -9) : road ? -24 : tunnelView ? -36 : -12
    const size = night ? 1 : stationScale
    if (tunnelView) place('building.lab', -9, -23)
    else place('station.security', x, z, 0, 0, size)
    if (ammo) {
      place('station.ammo', 0, 0, 0, 0, 1, night ? 0.29 : 0.034, night ? 'open' : 'closed')
      if (night) {
        eye.y += 0.29
        target.y += 0.29
      }
    }
    if (jeepView || road) jeep(jeepView ? 0 : -7.85, jeepView ? 0 : z + (night ? 0 : 10.37), size)
    if (road) {
      strip(0, 0, night ? 8 : 24, 24, true)
      strip(0, night ? -16.79 : -15, 8, night ? 9.58 : 6, true)
      strip(0, 16, 8, 8, true)
    } else if (!tunnelView) strip(0, 0, 24, 24, true)
    if (tunnelView) {
      tunnel(-32, 0, 8)
      place('tunnel.keeper.hatch', 32, 0, 0, 0, 1, 0, 'closed')
    }
    if (subject === 'prop.crate' || road) {
      for (const [u, v] of [
        [0, 0],
        [-1.263, 0],
        [-1.26, -1.26],
        [0, -1.25],
      ] as Pair[])
        place('prop.crate', u + (road ? 5 : 0), v, 0, 0, 1, 0.027)
      place('prop.crate', road ? 3.73 : -1.26, -1.26, 0, 0, 1, 1.227)
    }
    for (let j = -2; j <= 2; j++) path(j * 24, 24, j || road ? 10 : 11)
    if (!road) strip(0, tunnelView ? 4 : 16, 8, tunnelView ? 32 : 8)
    lamp(road ? (night ? -4.92 : -12.58) : -11.7, road ? -0.35 : 5.87, !ammo)
    lamp(road ? (night ? 4.84 : 12.58) : 10.25, road ? -10.83 : 7.4, !night)
    lamp(-25, 18.69, !night)
    lamp(23, 18.69, !night)
    guests(0, 24, 28)
    if (!road) guests(0, 16, 3, true, 1.8)
    garden([
      [-22, -17],
      [-16, -14],
      [-17, -7],
      [-23, -6],
      [-18, 6],
      [-22, 12],
      [-14, 13],
      [16, 11],
      [21, 9],
      [23, -6],
      [26, -7],
      [27, 0],
      [22, 12],
      [18, 14],
      [17, -13],
      [15, -17],
      [-12, 33],
      [-18, 35],
      [13, 33],
      [19, 36],
      [4, 36],
      [-32, 14],
      [32, 17],
      [-29, 2],
    ])
    for (const u of [-16, 6]) bed(u, 15, 8)
    if (!road && !night && !tunnelView) pen(-36, -12)
    if (tunnelView) focus.set(0, 0.57, 0)
    if (jeepView) focus.set(0, 2.1, 0)
    if (ammo && night) for (const l of lamps) l[3] *= 0.48
  }

  const box = new T.Box3()
  const visible = (a: AssetInstance) => !night || box.setFromObject(a.root).distanceToPoint(eye) < 34
  const scenery = batchCopies(still.filter(({ asset }) => visible(asset)))
  const crowd = batchCopies(people.filter(visible).map((asset) => ({ key: 'person.guest', asset })))
  scene.add(scenery.root, crowd.root)
  for (const { asset } of moving) if (visible(asset)) scene.add(asset.root)
  const shadows = night ? undefined : shadowPass([scenery.root])
  const walkers = night ? undefined : shadowPass([crowd.root, ...moving.map(({ asset }) => asset.root)])
  if (shadows && walkers) scene.add(shadows.mesh, walkers.mesh)
  const distance = ([x, y, z]: Light) => eye.distanceToSquared(new T.Vector3(x, y, z))
  lamps.sort((a, b) => distance(a) - distance(b))

  function iso(width: number, aspect: number, center: T.Vector3) {
    const h = width / aspect
    const camera = new T.OrthographicCamera(-width / 2, width / 2, h / 2, -h / 2, 1, 720)
    camera.position.copy(center).add(new T.Vector3(220, 220 * Math.sqrt(2 / 3), 220))
    camera.lookAt(center)
    return camera
  }
  return (t: number) => {
    people.forEach((guest, i) => guest.setPose('walk', t + i * 0.13))
    crowd.update()
    for (const { asset, clip } of moving) asset.setPose(clip, t)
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
      lamps,
      fog: [10, 34],
      viewport: [size.x, size.y],
    })
    renderer.info.autoReset = false
    renderer.info.reset()
    if (night) {
      const camera = new T.PerspectiveCamera(pair ? 68 : 52, w / h, 0.09, 34)
      camera.position.copy(eye)
      camera.lookAt(target)
      renderer.render(scene, camera)
    } else {
      renderer.render(scene, iso(pair ? 38 : view === 'river-far' ? 279 : group ? 184 : 103, w / h, focus))
      if (!pair) {
        // A same-scale crop of the running game's opening (or far) zoom.
        // Include a larger impression below for tiny ground props.
        const inset = (width: number, height: number, y: number, span: number, center: T.Vector3) => {
          const x = w - width - 16
          renderer.setScissorTest(true)
          for (const [edge, col] of [
            [5, 0x123849],
            [3, 0xfff5d5],
          ] as const) {
            renderer.setScissor(x - edge, y - edge, width + edge * 2, height + edge * 2)
            renderer.setClearColor(col)
            renderer.clear()
          }
          renderer.setViewport(x, y, width, height)
          renderer.setScissor(x, y, width, height)
          renderer.render(scene, iso(span, width / height, center))
          renderer.setScissorTest(false)
          renderer.setViewport(0, 0, w, h)
        }
        const k = w / 960
        const zoom = group ? PLAN_LOOK.zoomSteps.at(-1)! : PLAN_LOOK.zoomSteps[PLAN_LOOK.zoomStart]!
        const small = detail < 20 && !group
        if (small) {
          const center =
            subject === 'prop.jeep' || subject === 'tunnel.keeper'
              ? focus
              : subject === 'prop.crate'
                ? new T.Vector3(-0.54, 1.28, -0.54)
                : target
          inset(222 * k, 146 * k, 16 * k, subject === 'prop.jeep' ? detail * stationScale : detail, center)
        }
        inset(222 * k, 116 * k, (small ? 177 : 16) * k, (2 * zoom * 222 * k) / h, focus)
      }
    }
    const { triangles, calls } = renderer.info.render
    return { triangles, calls, textureBytes: shop.bytes }
  }
}

const scenes = pair
  ? [picture('builder'), picture('breach')]
  : [picture(view.endsWith('-breach') || view === 'river-night' ? 'breach' : 'builder')]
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
