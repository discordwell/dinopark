import * as T from 'three'
import { assetSpec, type AssetName } from '../../contract/asset-names.ts'
import type { AssetInstance, Look } from '../../contract/assets.ts'
import { getAsset } from '../../assets/registry.ts'
import { batchCopies, worldLights, lookStock, shadowPass, type Light } from '../../assets/looks/brochure/index.ts'

const params = new URLSearchParams(location.search)
const view = params.get('view') ?? 'builder'
const strip = view === 'breach-strip'
const pair = view === 'pair',
  park = view === 'builder-park'
const PI = Math.PI
const time = Number(params.get('t') ?? 1.14)
if (!Number.isFinite(time) || time < 0) throw Error('Expected a nonnegative time')
if (
  ![
    'builder',
    'builder-near',
    'builder-far',
    'builder-park',
    'breach-center',
    'breach-gate',
    'breach-path',
    'breach-strip',
    'pair',
  ].includes(view)
)
  throw Error('Unknown view')

type Point = [number, number]
const hallX = park ? -72 : -24,
  hallZ = park ? 48 : 24
function hall(x: number, y: number, z: number): [number, number, number] {
  return [hallX + (x + z) * Math.SQRT1_2, y, hallZ + (z - x) * Math.SQRT1_2]
}

function cameraFor(night: boolean, aspect: number) {
  if (night) {
    const camera = new T.PerspectiveCamera(pair ? 68 : 52, aspect, 0.09, 34)
    if (strip) {
      camera.position.set(0, 1.64, 10)
      camera.lookAt(0, 1.24, 0)
    } else if (view === 'breach-path') {
      camera.position.set(-1.45, 1.64, 35.77)
      camera.lookAt(16, 1.37, 27.3)
    } else if (view === 'breach-gate') {
      camera.position.set(12.64, 1.64, 32.3)
      camera.lookAt(12, 2.75, 24)
    } else {
      camera.position.set(...hall(pair ? 0.5 : 1.1, 1.64, pair ? 25.5 : 23.9))
      camera.lookAt(...hall(0, 4.97, 4))
    }
    return camera
  }
  const near = pair || view === 'builder-near'
  const width = pair ? 38 : near ? 46 : park ? 320 : view === 'builder-far' ? 184 : 103
  const w = width / 2,
    h = w / aspect
  const camera = new T.OrthographicCamera(-w, w, h, -h, 1, 720)
  const target = near
    ? new T.Vector3(...hall(0, 1, 2))
    : park
      ? new T.Vector3(2, 0, -16)
      : new T.Vector3(7, 0, 17)
  camera.position.copy(target).add(new T.Vector3(220, Math.sqrt(2 / 3) * 220, 220))
  camera.lookAt(target)
  return camera
}

function picture(look: Look) {
  const night = look === 'breach'
  const renderer = new T.WebGLRenderer({ antialias: !night, stencil: !night, preserveDrawingBuffer: true })
  const canvas = renderer.domElement
  if (night) canvas.className = 'night'
  document.body.append(canvas)
  const scene = new T.Scene()
  const shop = lookStock(look)
  if (night) scene.add(shop.atmosphere())
  const lamps: Light[] = []
  const still: { key: string; asset: AssetInstance }[] = []
  const guests: AssetInstance[] = []
  const animals: { asset: AssetInstance; x: number; z: number }[] = []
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
  function light(x: number, z: number, on = true, angle = 0) {
    const post = place('prop.lamp', x, z, 0, angle, 1, on ? 'on' : 'dead')
    lamps.push(...worldLights(post))
  }
  function walk(x: number, z: number, mask: number) {
    place('ground.path', x, z, mask).position.y = 0.021
  }
  const gates: T.Object3D[] = []
  function pen(x: number, z: number, cells: number, id: number) {
    const half = 12 * cells
    const floor = place('ground.pen', x, z, id)
    floor.position.y = 0.017
    floor.scale.set(half / 20, 1, half / 16)
    for (let side = 0; side < 4; side++) {
      const angle = (side * PI) / 2
      for (let i = 0; i < cells * 3; i++) {
        const u = 8 * i - half + 4
        const gate = side === 0 && i === 1
        const bay = place(
          gate ? 'gate.pen' : 'fence.electric',
          x + Math.cos(angle) * u + Math.sin(angle) * half,
          z + Math.cos(angle) * half - Math.sin(angle) * u,
          gate ? id : 0,
          angle,
          1,
          gate ? (night ? 'open' : 'closed') : night ? 'dead' : 'on',
        )
        if (gate) gates.push(bay)
      }
    }
    const asset = make('animal.apex')
    asset.root.scale.setScalar(night ? 1 : cells === 1 ? 1.12 : cells === 3 ? 2.07 : 1.48)
    scene.add(asset.root)
    animals.push({ asset, x, z })
  }
  function tree(x: number, z: number, i: number, scale = 1) {
    const palm = i % 5 === 0 || i % 5 === 3
    place(palm ? 'plant.areca' : 'plant.sea-almond', x, z, i % 5 === 1 ? 2 : i % 2, i * 1.61, scale)
    place('plant.rosette', x + 0.87, z + 0.46, i % 4, 0, scale)
  }
  place('ground.park', 0, 0)
  if (strip) {
    // The game's full tile stretched along local Z, including a junction. No scene kerb.
    place('ground.path', 0, 0).scale.set(8 / 24, 1, 96 / 24)
    place('ground.path', 12, -6, 0, PI / 2).scale.set(8 / 24, 1, 32 / 24)
    const on = !params.has('dark')
    light(-5.4, 1.6, on, PI + 0.5)
    light(5.4, 1.6, on, -0.5)
  } else if (park) {
    place('building.visitor-center', hallX, hallZ, 0, PI / 4)
    // The 12 by 8 site has grid lines from (-144,-96) to (144,96).
    pen(-72, -24, 2, 7)
    walk(-60, 36, 5)
    walk(-60, 60, 1)
    pen(12, -36, 3, 12)
    pen(84, -12, 1, 3)
    for (let x = -108; x <= 108; x += 24) {
      walk(x, 12, x === -108 ? 3 : x === 108 ? 9 : [-84, -12, 84].includes(x) ? 11 : x === -60 ? 14 : 10)
      walk(x, -84, x === -108 ? 6 : x === 108 ? 12 : 10)
      light(x, 17.4)
      light(x, -78.6)
    }
    for (const x of [-108, 108]) for (let z = -60; z <= -12; z += 24) walk(x, z, 5)
    for (let i = 0; i < 100; i++) {
      const x = i * 2 - 100
      if (i % 12 < 7 && Math.abs(x + 60) > 6) place('plant.rosette', x, 18.6, 1 + (i % 3), i, 1.33)
      if (i % 8 < 4) place('plant.rosette', x, -89, 2, i, 1.17)
    }
    const sites: Point[] = [
      [-96, -48],
      [-88, -37],
      [-90, -22],
      [-60, -40],
      [-38, -41],
      [-32, -49],
      [-42, -29],
      [-14, -60],
      [34, -58],
      [40, -44],
      [55, -26],
      [64, -32],
      [59, -52],
      [76, -47],
      [89, -31],
      [98, -60],
      [-115, 34],
      [-101, 45],
      [-91, 61],
      [-61, 74],
      [-49, 54],
      [-27, 30],
      [-20, 33],
      [6, 31],
      [17, 29],
      [56, 34],
      [77, 25],
      [102, 37],
      [110, 46],
      [121, 29],
    ]
    sites.forEach(([x, z], i) => tree(x, z, i, 1.32 + (i % 3) * 0.27))
  } else {
    const hallRoot = place('building.visitor-center', hallX, hallZ, 0, PI / 4)
    pen(24, 0, 2, 7)
    walk(-12, 36, 3)
    walk(12, 36, 27)
    walk(36, 36, 10)
    walk(60, 36, 9)
    walk(60, 12, 5)
    walk(60, -12, 5)
    walk(60, -36, 12)
    walk(36, -36, 10)
    walk(12, -36, 10)
    walk(-12, -36, 6)
    walk(-12, -12, 5)
    walk(-12, 12, 5)
    // A palm avenue with open lawns between stands and a few strays beyond it.
    const sites: Point[] = [
      [4, 16],
      [5, 3],
      [5, -11],
      [11, -17],
      [23, -19],
      [32, -19],
      [42, -13],
      [43, -4],
      [45, 9],
      [45, -2],
      [-8, 1],
      [-6, -6],
      [-17, -11],
      [-24, -9],
      [-32, -7],
      [-41, 2],
      [-45, 9],
      [-47, 15],
      [-44, 29],
      [-38, 36],
      [-32, 41],
      [-24, 45],
      [-17, 51],
      [-7, 56],
      [3, 49],
      [9, 45],
      [20, 51],
      [31, 46],
      [37, 45],
      [50, 44],
      [52, 25],
      [54, 10],
      [54, -9],
      [57, 45],
      [68, 19],
      [68, 3],
      [68, -29],
      [37, -44],
      [7, -45],
      [-32, -29],
      [-44, -16],
      [-64, 25],
      [-26, 65],
      [12, 69],
      [62, 64],
      [-32, 9],
      [-43, 6],
      [-28, 8],
      [-23, -17],
      [42, -28],
    ]
    sites.forEach(([x, z], i) => tree(x, z, i, 0.84 + ((i * 7) % 11) * 0.07))
    for (const [x, z] of [
      [9, 11],
      [17, -18],
      [42, 3],
      [-36, 39],
      [-20, 48],
      [48, 31],
      [6, 47],
      [27, 47],
    ] as const)
      place('plant.heliconia', x, z, 1, x)
    for (let i = 0; i < 15; i++) {
      place('plant.rosette', 4 + i * 3, -30.9, i % 4, i, 1.2)
      if (i % 3 === 0) light(6 + i * 3, -41, true, PI / 4)
    }
    for (const side of [-1, 1]) {
      for (let i = 0; i < 10; i++) {
        const [x, , z] = hall(side * (6.6 + i * 0.97), 0, 7.18 - 0.13 * i)
        place('plant.rosette', x, z, 1 + (i % 3), i, 0.92)
      }
    }
    for (let i = 0; i < 51; i++)
      if (i % 10 < 7 && Math.abs(i - 12) > 5) {
        place('plant.rosette', i, 40.82, 1 + (i % 3), i, 0.86)
        place('plant.rosette', i, 30.95, i % 4, i, 0.78)
      }
    for (const [x, z, on] of [
      [3, 41.3, true],
      [18, 30, true],
      [27, 41, true],
      [44, 41, true],
      [54, 18, true],
      [-6, 46, false],
    ] as const)
      light(x, z, on, PI / 4)
    const [lx, , lz] = hall(-5.58, 0, 15.3)
    light(lx, lz, true, PI / 4 + 0.34)
    lamps.push(
      ...worldLights(hallRoot),
      ...gates.flatMap(gate => worldLights(gate)),
      [6.76, 4.2, 26.57, 2.71],
      [20.67, 2.5, 38.94, 2.3],
    )
  }
  // Static copies are culled by their transformed bounds before any night instancing.
  const camera = cameraFor(night, 16 / 9)
  const distance = ([x, y, z]: Light) => camera.position.distanceToSquared(new T.Vector3(x, y, z))
  lamps.sort((a, b) => distance(a) - distance(b))
  const bounds = new T.Box3()
  const visible = night
    ? still.filter(
        ({ asset }) => bounds.setFromObject(asset.root).distanceToPoint(camera.position) < camera.far,
      )
    : still
  const scenery = batchCopies(visible)
  scene.add(scenery.root)
  const population = strip ? 0 : night ? 1 : park ? 40 : 52
  for (let i = 0; i < population; i++) guests.push(make('person.guest', i))
  const crowd = batchCopies(guests.map((asset) => ({ key: 'person.guest', asset })))
  scene.add(crowd.root)
  const shadows = night ? undefined : shadowPass([scenery.root])
  const moving = night ? undefined : shadowPass([crowd.root, ...animals.map((a) => a.asset.root)])
  if (shadows && moving) scene.add(shadows.mesh, moving.mesh)

  function animate(t: number) {
    for (const { asset, x, z } of animals) {
      if (night) {
        asset.root.position.set(8.79, 0, 21.55)
        asset.root.rotation.y = 1.08
        asset.setPose('roar', t)
      } else {
        const angle = (t * PI) / 10 + 0.27 - (x === 12 ? 0.88 : x === 84 ? -0.56 : 0)
        asset.root.position.set(x + Math.cos(angle) * 3 - 3, 0, z + Math.sin(angle) * 3 + 3)
        asset.root.rotation.y = -angle
        asset.setPose('walk', t)
      }
    }
    guests.forEach((g, i) => {
      if (night) {
        g.root.position.set(22.3, 0, 39.4)
        g.root.rotation.y = -PI / 2
        g.setPose('idle', 0)
        return
      }
      const lane = (i % 2 ? 1 : -1) * (0.65 + ((i * 1.17) % 1.83))
      const pace = (distance: number, offset: number) => {
        const p = (offset + 1.26 * t) % (2 * distance)
        return { d: Math.min(p, 2 * distance - p), dir: p < distance ? 1 : -1 }
      }
      g.root.scale.setScalar(park ? 1.9 : 1.43)
      if (park) {
        // Trace all four sides of the loop in both directions.
        const dir = i % 3 === 0 ? -1 : 1
        const p = (624 + ((dir * (1.26 * t + i * 15.45)) % 624)) % 624
        const [x, z, angle]: [number, number, number] =
          p < 216
            ? [p - 108, 12 + lane, PI / 2]
            : p < 312
              ? [108 + lane, 12 - (p - 216), PI]
              : p < 528
                ? [108 - (p - 312), -84 - lane, -PI / 2]
                : [-108 - lane, -84 + (p - 528), 0]
        g.root.position.set(x, 0.03, z)
        g.root.rotation.y = angle + (dir < 0 ? PI : 0)
      } else if (i < 31) {
        const { d, dir } = pace(63, i * 4.37 + 2)
        g.root.position.set(d - 8, 0.03, 36 + lane)
        g.root.rotation.y = (dir * PI) / 2
      } else if (i < 41) {
        const { d, dir } = pace(46, i * 6.6)
        g.root.position.set(-12 + lane, 0.03, d - 31)
        g.root.rotation.y = dir > 0 ? 0 : PI
      } else {
        const { d, dir } = pace(8.61, (i - 41) * 3.64)
        g.root.position.set(
          ...hall((i - 46) * 0.87, 0.066 + Math.min(0.23, Math.max(0, 2.71 - d) * 0.105), 6.17 + d),
        )
        g.root.rotation.y = PI / 4 + (dir > 0 ? 0 : PI)
      }
      g.setPose('walk', t + i * 0.13)
    })
    crowd.update()
    moving?.update()
  }
  function draw(t: number) {
    animate(t)
    const w = innerWidth / (pair ? 2 : 1),
      h = innerHeight,
      aspect = w / h
    const rows = params.get('rows') === '270' ? 270 : 180
    renderer.setPixelRatio(night ? 1 : Math.min(devicePixelRatio, 1.5))
    renderer.setSize(night ? Math.round(rows * aspect) : w, night ? rows : h, false)
    const size = renderer.getDrawingBufferSize(new T.Vector2())
    shop.setLights({
      sun: [-0.49, 0.55, 0.71],
      time: t,
      viewport: [size.x, size.y],
      lamps,
    })
    renderer.render(scene, cameraFor(night, aspect))
    const { triangles, calls } = renderer.info.render
    return { triangles, calls, textureBytes: shop.bytes }
  }
  return draw
}
const scenes = pair
  ? [picture('builder'), picture('breach')]
  : [picture(view.startsWith('breach') ? 'breach' : 'builder')]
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
let seconds = time
frame(seconds)
window.__viewerReady = true
addEventListener('resize', () => frame(seconds))
addEventListener('keydown', ({ key }) => {
  if (key === 'ArrowRight' || key === 'ArrowLeft')
    frame((seconds = Math.max(0, seconds + (key === 'ArrowRight' ? 0.1 : -0.1))))
})
