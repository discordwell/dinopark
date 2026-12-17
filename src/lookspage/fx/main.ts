import * as T from 'three'
import { assetSpec, type AssetName } from '../../contract/asset-names.ts'
import type { AssetInstance, Look } from '../../contract/assets.ts'
import { getAsset } from '../../assets/registry.ts'
import { batchCopies, lookStock, shadowPass, type Light } from '../../assets/looks/brochure/index.ts'
import { ASSET_LIGHTS, NIGHT_LIGHTS } from '../../core/data/look.ts'
import { PLAN_LOOK } from '../../core/data/planLook.ts'
import { applyIso, createIsoCamera } from '../../gfx/rigs/iso.ts'
import { subjects, views } from './views.ts'

type Point = [number, number, number]
const params = new URLSearchParams(location.search)
const view = params.get('view') ?? 'set-pair'
if (!views.includes(view)) throw Error('Unknown view ' + view)
const set = view === 'set-builder',
  pair = view === 'set-pair',
  fight = view === 'fx-night'
const map = view === 'console-day',
  far = set || map
const subject = subjects.find((s) => view.startsWith(s))
const shot = subject === 'fx.muzzle' || subject === 'fx.tracer' || subject === 'fx.blood'
const relay = pair || subject === 'marker.relay' || subject === 'fx.spark'
const PI = Math.PI

function cameraFor(night: boolean, aspect: number) {
  if (night) {
    const camera = new T.PerspectiveCamera(pair ? 68 : 52, aspect, 0.09, 34)
    let eye: [number, number] = [12, 42],
      aim: Point = [12, 2.53, 36]
    if (relay) {
      eye = pair ? [15.6, 44.54] : [15.02, 48.58]
      aim = [12, pair ? 4.81 : 5.15, 36]
    }
    switch (subject) {
      case 'fx.spark':
        eye = [12.34, 38.26]
        aim = [12, 1.97, 36]
        break
      case 'fx.flare-glow':
        eye = [12.62, 38.54]
        aim = [12, 0.73, 36]
        break
      case 'fx.muzzle':
        eye = [12, 42]
        aim = [12, 1.64, 36]
        break
      case 'fx.tracer':
        eye = [10.72, 40.8]
        aim = [10.92, 1.51, 36]
        break
      case 'fx.blood':
        eye = [12, 37.4]
        aim = [12, 1.34, 36]
        break
      case 'fx.dust':
        eye = [15.93, 43.38]
        aim = [12, 1.53, 36]
        break
      case 'marker.team':
        eye = [12.39, 39.23]
        aim = [12, 0.17, 36]
        break
      case 'marker.incident':
        eye = [11.86, 40.7]
        aim = [12, -0.1, 36]
        break
      case 'fx.stun':
        eye = [11.4, 39.61]
        aim = [12, 1.32, 36]
        break
    }
    camera.position.set(eye[0], 1.64, eye[1])
    camera.lookAt(...aim)
    return camera
  }
  const camera = createIsoCamera()
  let target: Point = [12, 2.5, 36]
  if (relay) target = [12, subject === 'fx.spark' ? 2.5 : 5.2, 36]
  if (shot) target = [16, 2.28, 52]
  if (subject === 'fx.muzzle') target = [9.1, 2.35, 58.9]
  if (subject === 'fx.flare-glow') target = [12, 0.71, 45]
  if (subject === 'fx.blood') target = [23, 2.35, 45]
  if (subject === 'fx.dust' || subject === 'marker.incident' || subject === 'fx.stun') target = [24, 3.7, 4]
  if (subject === 'marker.team') target = [-7, 5, 36]
  if (far) target = [6, 0, 15]
  // Default and far are the packet widths. Allow checking the actual
  // whole-site console zoom as well, without changing the staged scene.
  const zoom = params.get('zoom')
  if (zoom === 'site' || zoom === 'start') {
    applyIso(
      camera,
      {
        target: { x: target[0], z: target[2] },
        step: zoom === 'site' ? PLAN_LOOK.zoomSteps.length - 1 : PLAN_LOOK.zoomStart,
      },
      aspect,
    )
    return camera
  }
  const w = (pair ? 38 : far ? 184 : 103) / 2
  Object.assign(camera, { left: -w, right: w, top: w / aspect, bottom: -w / aspect, near: 1, far: 720 })
  camera.position.set(...target).add(new T.Vector3(220, Math.sqrt(2 / 3) * 220, 220))
  camera.lookAt(...target)
  camera.updateProjectionMatrix()
  return camera
}

function picture(look: Look) {
  const night = look === 'breach',
    shop = lookStock(look)
  const renderer = new T.WebGLRenderer({ antialias: !night, stencil: !night, preserveDrawingBuffer: true })
  if (night) renderer.domElement.className = 'night'
  document.body.append(renderer.domElement)
  const scene = new T.Scene()
  if (night) scene.add(shop.atmosphere())
  const lamps: Light[] = [],
    pulses: ((elapsed: number) => void)[] = []
  const still: { key: string; asset: AssetInstance }[] = []
  const moving: T.Object3D[] = []
  const guests: { key: string; asset: AssetInstance }[] = []
  const poses: ((elapsed: number) => void)[] = []
  const make = (name: AssetName, variant = 0) => getAsset(name, assetSpec(name).size, variant, look)
  function place(name: AssetName, x: number, z: number, variant = 0, yaw = 0, scale = 1, clip = '') {
    const asset = make(name, variant)
    const root = asset.root
    root.position.set(x, 0, z)
    root.rotation.y = yaw
    root.scale.setScalar(scale)
    if (clip) asset.setPose(clip, 0)
    for (const [u, y, v, power] of ASSET_LIGHTS[name] ?? []) {
      const p = root.localToWorld(new T.Vector3(u, y, v))
      lamps.push([p.x, p.y, p.z, power])
    }
    still.push({ key: name + '#' + variant + clip, asset })
    return root
  }
  // Keep map faces and already instanced effects out of the scenery batch.
  function actor(name: AssetName, at: Point, yaw: number, clip = '', time = 0, scale = 1, variant = 0) {
    const asset = make(name, variant)
    asset.root.position.set(...at)
    asset.root.rotation.y = yaw
    asset.root.scale.setScalar(scale)
    if (clip) {
      const pose = (dt: number) => asset.setPose(clip, Math.max(0, time + dt))
      poses.push(pose)
      pose(0)
    }
    scene.add(asset.root)
    moving.push(asset.root)
    return asset.root
  }
  function pulse(at: Point, fn: (dt: number) => number) {
    const lamp: Light = [...at, 0]
    lamps.push(lamp)
    pulses.push((dt) => {
      lamp[3] = fn(dt)
    })
  }
  function tree(x: number, z: number, i: number) {
    const size = 0.86 + ((i * 7) % 9) * 0.078
    place(i % 5 < 2 ? 'plant.areca' : 'plant.sea-almond', x, z, i % 3, i * 1.61, size)
    place('plant.rosette', x + 0.94, z - 0.41, i % 4, i, size)
  }
  function walk(x: number, z: number, mask: number) {
    place('ground.path', x, z, night ? mask + 16 : mask).position.y = 0.021
  }
  function guest(i: number, x: number, z: number, yaw: number) {
    const asset = make('person.guest', i)
    asset.root.position.set(x, 0.03, z)
    asset.root.rotation.y = yaw
    asset.root.scale.setScalar(far ? 1.9 : 1.43)
    const pose = (dt: number) => asset.setPose('walk', i * 0.319 + 1.14 + dt)
    pose(0)
    poses.push(pose)
    guests.push({ key: 'person.guest', asset })
  }

  place('ground.park', 0, 0)
  if (!night && params.has('zoom')) {
    for (const x of [-640, 0, 640])
      for (const z of [-640, 0, 640]) {
        if (x || z) place('ground.park', x, z)
      }
  }
  place('building.visitor-center', -24, 0, 0, PI / 4)
  const pen = place('ground.pen', 24, 0, 7)
  pen.position.y = 0.017
  pen.scale.set(48 / 40, 1, 48 / 32)
  for (let side = 0; side < 4; side++) {
    const a = (side * PI) / 2
    for (let i = 0; i < 6; i++) {
      const u = i * 8 - 20,
        x = 24 + Math.cos(a) * u + Math.sin(a) * 24,
        z = Math.cos(a) * 24 - Math.sin(a) * u
      if (!side && i === 1) place('gate.pen', x, z, 7, a, 1, night ? 'open' : 'closed')
      else if (night && !side && i === 2) place('fence.broken', x, z)
      else place('fence.electric', x, z, 0, a, 1, night ? 'dead' : 'on')
    }
  }

  for (let x = -60; x <= 60; x += 24) {
    walk(x, 36, x === -60 ? 3 : x === 60 ? 9 : x === -12 || x === 12 ? 11 : 10)
    walk(x, -36, x === -60 ? 6 : x === 60 ? 12 : 10)
  }
  walk(-12, 12, 4)
  for (const x of [-60, 60]) for (const z of [-12, 12]) walk(x, z, 5)
  place('station.security', -36, 25, 0, PI / 4, 1.46)
  const grove = [
    [-52, 19],
    [-47, 26],
    [-44, 31],
    [-54, 11],
    [-35, 17],
    [-28, 19],
    [-25, 24],
    [-17, 27],
    [-28, 45],
    [-26, 53],
    [-19, 49],
    [-15, 56],
    [-11, 51],
    [-9, 56],
    [0, 54],
    [-6, 49],
    [-3, 27],
    [-5, 21],
    [24, 28],
    [28, 30],
    [38, 26],
    [46, 27],
    [52, 22],
    [53, 14],
    [54, -4],
    [48, 45],
    [41, 47],
    [45, 54],
    [48, 57],
    [43, 55],
    [39, 49],
    [2, 73],
    [13, 84],
    [-5, 78],
    [5, 15],
    [6, 1],
    [8, -13],
    [14, -18],
    [32, -16],
    [41, -13],
    [44, -3],
    [43, 7],
    [-7, -13],
    [-14, -19],
    [-27, -18],
    [-32, -16],
    [-41, -10],
    [-45, -1],
    [-43, 4],
    [-5, -26],
    [4, -28],
    [13, -29],
    [24, -30],
    [29, -29],
    [36, -28],
    [52, -21],
    [-53, -22],
    [-51, -7],
    [-67, -15],
    [-71, -7],
    [-72, 13],
    [-69, 21],
    [-69, 30],
    [-55, -43],
    [-52, -48],
    [-39, -43],
    [-23, -45],
    [-19, -44],
    [2, -43],
    [5, -46],
    [16, -45],
    [21, -42],
    [24, -49],
    [35, -45],
    [53, -44],
    [43, -42],
    [60, -49],
    [69, -24],
    [68, -19],
    [69, 9],
    [70, 29],
    [65, 44],
    [55, 47],
    [51, 51],
    [-47, 46],
    [-50, 49],
    [-38, 48],
    [-36, 54],
    [-39, 58],
    [-48, 62],
  ] as const
  grove.forEach(([x, z], i) => tree(x, z, i))
  for (let i = 0; i < 48; i++) {
    const x = i * 2.27 - 49
    if (i % 6 < 4) place('plant.rosette', x, -41.2, i % 4, i, 1.28)
    if (Math.abs(x - 12) < 6 || Math.abs(x + 12) < 6) continue
    if (i % 9 < 6) place('plant.rosette', x, 30.95, i % 4, i, 1.16)
    if (i % 8 < 5) place('plant.rosette', x, 41.13, i % 4, i)
    if (i % 7 === 2) place('plant.heliconia', x, 28.94, i % 3, i)
  }
  for (const [x, z] of [
    [-43, 41.5],
    [-19, 30.5],
    [-5, 41.4],
    [0.1, 30.6],
    [22.75, 41.4],
    [-42, -30.6],
    [-18, -30.6],
    [6, -30.6],
    [30, -30.6],
    [42, 30.6],
    [54.6, 13],
    [54.6, -22],
  ] as const) {
    const on = !night || x < 0 || (x === 22.75 && !relay) || (subject === 'fx.dust' && x === 0.1 && z > 0)
    place('prop.lamp', x, z, 0, PI / 4, 1, on ? 'on' : 'dead')
    if (on) lamps.push([x, 6.07, z, 11])
  }

  function flare(x: number, z: number) {
    actor('fx.flare-glow', [x, 3, z], 0, 'burn', 1.2)
    pulse([x, 1, z], (dt) => {
      const t = 1.14 + dt
      return NIGHT_LIGHTS.flare.power * (0.85 + 0.15 * Math.sin(t * 23 + x) * Math.sin(t * 7.3))
    })
  }
  function gun(
    x: number,
    z: number,
    yaw: number,
    scale: number,
    distance: number,
    flash: boolean,
    streak: boolean,
  ) {
    const dx = Math.sin(yaw),
      dz = Math.cos(yaw)
    const line = (d: number): Point => [x + dx * d, 1.32 * scale, z + dz * d]
    actor('person.detail', [x, 0.023, z], yaw, 'fire', 0.0575, scale, 0)
    if (flash) actor('fx.muzzle', line(0.78 * scale), yaw, 'fire', 0.0575, scale)
    if (streak)
      actor(
        'fx.tracer',
        line((distance + 0.78 * scale) / 2),
        yaw,
        'fire',
        0.095,
        (distance - 0.78 * scale) / 6,
      )
    if (night && flash) muzzleLamp([x, 1.64, z])
    return line(distance)
  }
  function muzzleLamp(at: Point) {
    const m = NIGHT_LIGHTS.muzzle
    pulse(at, (dt) => m.power * Math.max(0, 1 - Math.max(0, 0.0575 + dt) / m.seconds))
  }

  if (relay || set) {
    const switching = subject === 'fx.spark' || set
    const state = switching ? 'on' : 'dead'
    place('relay.box', 12, 36, 0, 0, 1, state)
    place('marker.relay', 12, 36, 0, 0, 1, state)
    if (switching) {
      actor('fx.spark', [12, assetSpec('relay.box').size[1], 36], 0, 'on', 0.14)
      const r = NIGHT_LIGHTS.relayOn
      pulse([12, 2.5, 36], (dt) => r.power * Math.max(0, 1 - Math.max(0, 0.14 + dt) / r.seconds) ** 2)
    }
  }
  if (!night) {
    for (let i = 0; i < 43; i++) {
      const x = i * 2.74 - 57,
        s = i % 2 ? -1 : 1
      if (Math.abs(x - 12) < 4.4 || (set && Math.abs(x) < 3)) continue
      guest(i, x, 36 + s * (0.65 + ((i * 1.17) % 1.83)), (s * PI) / 2)
    }
    for (let i = 0; i < 10; i++) {
      guest(i + 43, -12 + Math.sin(i * 2.42) * 1.76, 14 + 1.94 * i, i % 2 ? 0 : PI)
      guest(i + 53, 60 - Math.cos(i * 1.74) * 2.36, 27 - 5.62 * i, i % 2 ? PI : 0)
    }
    for (let i = 0; i < 16; i++) guest(i + 63, -48 + 6.5 * i, -36 + 1.6 * Math.sin(i * 1.41), PI / 2)
    if (subject === 'fx.dust' || set) {
      actor('animal.triceratops', [20, 0.017, 5], 1.72, 'charge', 1.28, 1.73)
      actor('fx.dust', [20, 1.73, 5], 0, 'charge', 0.73, 1.73)
    } else {
      actor('animal.apex', [23, 0.017, 5], -0.64, 'walk', 1.14, 1.48)
    }
    if (shot || set) {
      const target = gun(
        8,
        60,
        PI * 0.75,
        1.9,
        21.2,
        subject === 'fx.muzzle' || set,
        subject === 'fx.tracer' || set,
      )
      actor('animal.velociraptor', [23.1, 0, 44.91], -0.76, 'run', 0.38, 2.12)
      if (subject === 'fx.blood' || set) actor('fx.blood', target, 0, 'attack', 0.22, 1.9)
    }
    if (subject === 'fx.flare-glow' || set) flare(set ? 0 : 12, 45)
    if (subject === 'marker.incident' || far) actor('marker.incident', [24, 8, 0], 0)
    if (subject === 'marker.team' || far) {
      actor('marker.team', [-7, 8, 36], 0)
      actor('person.detail', [-7, 0.03, 36], PI / 2, 'run', 0.29, 1.43, 3)
    }
    if (subject === 'fx.stun' || far) {
      if (far) actor('animal.gallimimus', [16, 0.017, 13], -1.96, 'stunned', 1.23, 1.34)
      actor('fx.stun', far ? [16, 5.2, 13] : [20.6, 9, 8], 0, 'fire', 0.215)
    }
  } else if (fight) {
    // All four sources on the crosswalk, six metres from the viewer.
    const hit = gun(8.25, 36, PI / 2, 1, 6.55, true, true)
    actor('animal.apex', [15.42, 0, 34.53], -1.01, 'attack', 0.71)
    actor('fx.blood', hit, 0, 'attack', 0.28)
    flare(12.82, 36)
  } else if (subject === 'fx.muzzle') {
    actor('animal.apex', [13.46, 0, 29.89], -0.2, 'attack', 0.73)
    actor('fx.muzzle', [12, 1.4, 41.1], PI, 'fire', 0.0575)
    actor('fx.tracer', [12, 1.4, 37.5], PI, 'fire', 0, 9 / 6)
    muzzleLamp([12, 1.64, 42])
  } else if (subject === 'fx.tracer') {
    gun(8.3, 36, PI / 2, 1, 6, true, true)
    actor('animal.dilophosaurus', [14.81, 0, 36.12], -1.78, 'attack', 0.31)
  } else if (subject === 'fx.blood') {
    actor('person.detail', [12, 0.025, 36], 0, 'tackle', 0.105, 1, 4)
    actor('fx.blood', [12, 1.4, 36], 0, 'attack', 0.236)
  } else if (subject === 'fx.flare-glow') {
    flare(12, 36)
    actor('animal.apex', [11.5, 0, 30.75], 0.35, 'walk', 0.7)
  } else if (subject === 'fx.dust') {
    actor('animal.triceratops', [12, 0, 36], -0.49, 'charge', 1.28)
    actor('fx.dust', [12, 1, 36], 0, 'charge', 0.73)
  } else if (subject === 'fx.stun') {
    actor('animal.velociraptor', [12.25, 0, 35.14], -1.11, 'attack', 0.33)
    actor('fx.stun', [12, 1.31, 36], 0, 'fire', 0.215)
  } else if (subject === 'marker.team' || subject === 'marker.incident') {
    // The console has no physical night location. Let the scuffed enamel
    // lie among the maps, with the player looking down from the walk.
    actor(subject, [12, 0.03, 36], -0.072)
  }

  const camera = cameraFor(night, 16 / 9),
    bounds = new T.Box3()
  const visible = night
    ? still.filter(
        ({ asset }) => bounds.setFromObject(asset.root).distanceToPoint(camera.position) < camera.far,
      )
    : still
  const park = batchCopies(visible),
    crowd = batchCopies(guests)
  scene.add(park.root, crowd.root)
  const shadows = night ? undefined : shadowPass([park.root])
  const people = night ? undefined : shadowPass([crowd.root, ...moving])
  if (shadows && people) scene.add(shadows.mesh, people.mesh)
  const distance = ([x, y, z]: Light) => camera.position.distanceToSquared(new T.Vector3(x, y, z))
  lamps.sort((a, b) => distance(a) - distance(b))

  return (dt: number) => {
    for (const pose of poses) pose(dt)
    for (const update of pulses) update(dt)
    crowd.update()
    people?.update()
    const w = innerWidth / (pair ? 2 : 1),
      h = innerHeight
    renderer.setPixelRatio(night ? 1 : Math.min(devicePixelRatio, 1.5))
    renderer.setSize(night ? Math.round((180 * w) / h) : w, night ? 180 : h, false)
    const size = renderer.getDrawingBufferSize(new T.Vector2())
    shop.setLights({
      sun: [-0.49, 0.55, 0.71],
      time: 1.14 + dt,
      viewport: [size.x, size.y],
      eye: 0.72,
      lamps,
      fog: [10, 34],
    })
    renderer.render(scene, cameraFor(night, w / h))
    const { triangles, calls } = renderer.info.render
    return { triangles, calls, textureBytes: shop.bytes }
  }
}

const pictures = pair
  ? [picture('builder'), picture('breach')]
  : [picture(view.endsWith('-breach') || fight ? 'breach' : 'builder')]
// t is an offset in seconds from the selected exposure. Step without a render loop.
let seconds = Number(params.get('t') ?? 0)
if (!Number.isFinite(seconds)) throw Error('Expected a finite offset')
function draw() {
  const scene = { triangles: 0, calls: 0, textureBytes: 0 }
  for (const picture of pictures) {
    const stats = picture(seconds)
    scene.triangles += stats.triangles
    scene.calls += stats.calls
    scene.textureBytes += stats.textureBytes
  }
  Object.assign(window, { __stats: { ...scene, scene } })
}
draw()
window.__viewerReady = true
addEventListener('resize', draw)
addEventListener('keydown', ({ key }) => {
  if (key === 'ArrowRight' || key === 'ArrowLeft') {
    seconds += key === 'ArrowRight' ? 0.02 : -0.02
    draw()
  }
})
