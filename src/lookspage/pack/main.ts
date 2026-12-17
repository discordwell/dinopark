import * as T from 'three'
import { assetSpec, type AssetName } from '../../contract/asset-names.ts'
import type { AssetInstance, Look } from '../../contract/assets.ts'
import { getAsset } from '../../assets/registry.ts'
import { batchCopies, worldLights, lookStock, shadowPass, type Light } from '../../assets/looks/brochure/index.ts'
import { batchPack } from '../../assets/looks/brochure/index.ts'

const params = new URLSearchParams(location.search),
  view = params.get('view') ?? 'set-pair'
const pair = view === 'set-pair',
  set = view === 'set-builder',
  six = view === 'detail-six'
const tunnel = view === 'velociraptor-tunnel',
  truce = view === 'pack-truce'
const raptor = 'animal.velociraptor',
  dilo = 'animal.dilophosaurus',
  compy = 'animal.compy',
  detail = 'person.detail',
  keeper = 'person.keeper'
const subject = pair ? dilo : [raptor, dilo, compy, detail, keeper].find((n) => view.startsWith(n + '-'))
const PI = Math.PI
let time = Number(params.get('t') ?? 0)
if (!Number.isFinite(time) || time < 0 || !(subject || six || set || truce || tunnel))
  throw Error('Unknown view or time')
if (six) document.body.style.flexDirection = 'column'
type Point = [number, number]
type Aim = [number, number, number]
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
  const actors: AssetInstance[] = [],
    pack: AssetInstance[] = []
  const live: ((t: number) => void)[] = []
  let eye: Point = [0, 4],
    focus: Aim = [0, 1, 0]
  const width = pair ? 38 : set ? 184 : six ? 9.5 : 103
  function camera(aspect: number) {
    if (night) {
      const c = new T.PerspectiveCamera(pair ? 68 : 52, aspect, 0.09, 34)
      // For a single row crop the centre 90 rows of the 320 x 180 print.
      if (six) c.setViewOffset(320, 180, 0, 45, 320, 90)
      c.position.set(eye[0], 1.64, eye[1])
      c.lookAt(...focus)
      return c
    }
    const w = width / 2,
      h = w / aspect
    const c = new T.OrthographicCamera(-w, w, h, -h, 1, 720)
    c.position.set(...focus).add(new T.Vector3(220, 220 * Math.sqrt(2 / 3), 220))
    c.lookAt(...focus)
    return c
  }
  function make(name: AssetName, v = 0) {
    return getAsset(name, assetSpec(name).size, v, look)
  }
  function place(name: AssetName, x: number, z: number, v = 0, yaw = 0, scale = 1, clip = '') {
    const a = make(name, v)
    a.root.position.set(x, 0, z)
    a.root.rotation.y = yaw
    a.root.scale.setScalar(scale)
    if (clip) a.setPose(clip, 0)
    still.push({ asset: a, key: name === 'person.guest' ? name : name + v + clip })
    return a.root
  }
  function character(
    name: AssetName,
    x: number,
    z: number,
    yaw: number,
    clip: string,
    offset: number,
    v = 0,
    scale = 1,
  ) {
    const a = make(name, v)
    a.root.scale.setScalar(scale)
    a.root.rotation.y = yaw
    a.root.position.set(x, 0.024, z)
    const backwards = clip === 'attack' || clip === 'leap'
    const pose = (t: number) => a.setPose(clip, backwards ? Math.max(0, offset - t) : offset + t)
    pose(time)
    live.push(pose)
    if (name === compy) pack.push(a)
    else actors.push(a)
    return a.root
  }
  function walk(x: number, z: number, mask: number) {
    const path = place('ground.path', x, z, mask)
    path.position.y = 0.021
    return path
  }
  function lamp(x: number, z: number, on = true) {
    const post = place('prop.lamp', x, z, 0, 0.5, 1, on ? 'on' : 'dead')
    lamps.push(...worldLights(post))
  }
  function tree(x: number, z: number, i: number, scale = 1) {
    place(i % 3 ? 'plant.areca' : 'plant.sea-almond', x, z, i % 3, i, scale)
    place('plant.rosette', x - 0.5, z + 0.5, i % 4, i, scale)
  }
  function pen(cx: number, cz: number, id: number) {
    const floor = place('ground.pen', cx, cz, id)
    floor.position.y = 0.017
    floor.scale.set(48 / 40, 1, 48 / 32)
    for (let j = 0; j < 4; j++)
      for (let i = 0; i < 6; i++) {
        const u = 8 * i - 20,
          angle = (j * PI) / 2
        const x = cx + Math.sin(angle) * 24 + Math.cos(angle) * u
        const z = cz + Math.cos(angle) * 24 - Math.sin(angle) * u
        if (j === 0 && i === 1) {
          const gate = place('gate.pen', x, z, id, angle, 1, night ? 'open' : 'closed')
          if (night) lamps.push(...worldLights(gate).slice(0, 2))
        } else place('fence.electric', x, z, 0, angle, 1, night ? 'dead' : 'on')
      }
    for (const [i, [x, z]] of (
      [
        [17, -16],
        [18, -9],
        [-17, 15],
        [-15, 4],
        [-8, -18],
        [2, -18],
        [20, 1],
      ] as Point[]
    ).entries())
      tree(cx + x, cz + z, i, 1.26)
    for (const [i, [x, z]] of (
      [
        [18, 4],
        [8, -17],
        [-6, 14],
        [-17, -8],
        [14, -12],
        [-16, 7],
      ] as Point[]
    ).entries())
      place('plant.heliconia', cx + x, cz + z, i % 2, i, 1.2)
  }
  place('ground.park', 0, 0)
  if (six) {
    walk(0, 0, 0)
    if (night) {
      eye = [0, 4.68]
      focus = [0, 0.959, 0]
      lamp(-3.3, 2.6)
      lamp(3.3, 2.6)
      // Light spilling from the station canopy behind the player.
      lamps.push([-3.34, 2.7, 2.41, 5.4], [3.34, 2.7, 2.41, 5.4])
      pen(12, -36, 18)
    } else focus = [0, 0.903, 0]
    for (let i = 0; i < 6; i++) {
      const x = (i - 2.5) * 1.2
      const dir = night ? 0 : PI / 4
      character(
        detail,
        Math.cos(dir) * x,
        -Math.sin(dir) * x,
        dir,
        night ? 'wait' : ['wait', 'idle', 'aim', 'idle', 'wave', 'wait'][i]!,
        [1.45, 0.53, 0.07, 1.68, 0.9, 0.1][i]!,
        i,
      )
    }
  } else if (tunnel) {
    // The service bore is a stretch of paving folded up on two sides.
    // Recessed dead fence returns give the walls a rhythm at 8 m intervals.
    eye = [0, 6]
    focus = [0, 1.054, 0]
    walk(0, 0, 0)
    const roof = place('ground.path', 0, 0)
    roof.position.y = 2.65
    for (const s of [-1, 1]) {
      const wall = place('ground.path', s * 1.2, 0)
      wall.rotation.z = (s * PI) / 2
      for (const z of [-8, 0, 8]) {
        const bay = place('fence.electric', s * 1.2, z, 0, (-s * PI) / 2, 1, 'dead')
        bay.scale.set(1, 0.65, 0.12)
      }
    }
    lamps.push([0.35, 2.22, 7.2, 3.2])
    character(raptor, 0, 0, 0, 'run', 0.076)
  } else if (night) {
    pen(12, -36, 18)
    for (const x of [-24, 0, 24]) walk(x, 0, x ? 10 : 26)
    for (let i = 0; i < 10; i++) {
      const z = -7 - (i % 2) * 1.6
      tree(-17 + 3.67 * i, z, i)
    }
    if (truce) {
      eye = [0, 12]
      focus = [0, 0.88, 0]
      for (const x of [-4, 0, 4]) {
        const z = 12 - Math.sqrt(144 - x * x)
        character(
          raptor,
          x,
          z,
          x < 0 ? -1.29 : Math.atan2(-x, 12 - z),
          x < 0 ? 'eat' : x ? 'leap' : 'idle',
          x < 0 ? 0.68 : x ? 0.246 : 0.52,
        )
      }
      lamp(-5.56, 1.42)
      lamp(6.24, 1.42)
      // The pack has reached the light spilling from the station entrance.
      lamps.push([-2.81, 3.54, 2.71, 4.8], [2.26, 3.54, 2.71, 2.15])
    } else if (subject === raptor) {
      eye = [1.97, 2.12]
      focus = [0.49, 0.704, 0.571]
      character(raptor, 0, 0, 0.329, 'attack', 0.19)
      lamp(3.91, 0.29)
    } else if (subject === dilo) {
      eye = pair ? [0.48, 5.13] : [2.98, 4.23]
      focus = pair ? [-0.161, 1.51, 0.82] : [0.01, 1.41, 0.449]
      character(dilo, 0, 0, pair ? -0.209 : -0.283, 'walk', 0.099)
      lamp(pair ? 2.61 : 4.6, 3.917)
    } else if (subject === detail) {
      eye = [-0.37, 2.33]
      focus = [0, 1.04, 0]
      lamp(-2.49, 0.35)
      lamps.push([1.86, 3.16, 2.14, 3.43])
      character(detail, 0, 0, -0.342, 'wait', 0.081, 0)
      character(detail, 2.48, -2.55, 1.23, 'aim', 0.24, 2)
    } else {
      const feeding = subject === compy
      eye = feeding ? [0.16, 2.27] : [0.48, 1.627]
      focus = feeding ? [0, 0.32, 0.245] : [-0.2, 0.124, -0.157]
      lamp(-1.6, 1.94)
      character(keeper, -0.22, -0.354, 1.23, 'death', 60)
      if (feeding) {
        for (let i = 0; i < 20; i++) {
          const angle = i * 2.39,
            r = i < 6 ? 1.09 + i * 0.101 : 1.41 + i * 0.143
          const x = i === 0 ? 0.35 : Math.sin(angle) * r,
            z = Math.cos(angle) * r * (i < 6 ? 0.73 : 0.49) - 0.23
          character(
            compy,
            x,
            z,
            i === 0 ? -0.661 : i === 4 ? -0.55 : angle + PI,
            i === 0 || i === 2 ? 'idle' : i === 4 ? 'attack' : 'eat',
            i === 4 ? 0.27 : 0.27 + ((i * 0.171) % 0.304),
          )
        }
      } else {
        character(compy, -1.11, -1.26, 1, 'eat', 0.23)
        character(compy, 1.25, -1.47, -0.46, 'idle', 0.26)
      }
    }
  } else {
    // The hall sits astride four cells at the west end. A public loop
    // encircles the two paddocks and passes a planted service court.
    const animal = subject === raptor || subject === dilo
    focus = set
      ? [21, 0, -16]
      : animal
        ? [12, 3, -36]
        : subject === keeper
          ? [0, 1, -6]
          : subject === detail
            ? [-17, 1, 4]
            : [13, 1, 12]
    place('building.visitor-center', -36, 12, 0, PI / 4)
    pen(12, -36, 18)
    if (set) pen(60, -36, 23)
    // Keep staff and visitors the same scale in every frame. The crowd
    // uses the wider-map scale for staff views so a uniform still reads.
    const scale = set || subject === detail || subject === keeper ? 1.9 : 1.43
    const end = set ? 96 : 48
    for (let x = -24; x <= end; x += 24) {
      walk(x, 0, x === -24 ? 7 : x === end ? 9 : x === 0 ? 15 : 10)
      walk(x, -72, x === -24 ? 6 : x === end ? 12 : 10)
      lamp(x + 5, -66.7)
      lamp(x - 5, 5.49)
    }
    walk(0, 24, 3)
    walk(24, 24, 8)
    for (const x of [-24, end]) for (const z of [-48, -24]) walk(x, z, 5)
    for (let i = 0; i < (set ? 39 : 24); i++) {
      const x = -22 + i * 2.88 + 1.26 * Math.sin(i * 2.87),
        z = i % 3 ? -1.12 : 1.32
      const guest = make('person.guest', (i * 3) % 4)
      guest.setPose('walk', i * 0.14)
      guest.root.position.set(x, 0.024, z + 0.53 * Math.sin(i * 2))
      guest.root.rotation.y = z > 0 ? PI / 2 : -PI / 2
      guest.root.scale.setScalar(scale)
      still.push({ asset: guest, key: 'person.guest' })
    }
    for (let i = 0; i < 23; i++) {
      const z = -7 - i * 2.61,
        x = i % 2 ? -24 : end
      const guest = place('person.guest', x + Math.cos(i) * 1.41, z, i % 4, i % 3 ? 0 : PI, scale, 'walk')
      guest.position.y = 0.024
    }
    // Finish the service lane with the low rosettes from the hall.
    for (let i = 0; i < 14; i++) {
      place('plant.rosette', i * 2 - 1.5, 29.6, i % 4, i, 1.34)
      if (i < 6) place('plant.rosette', 29.69, 28.16 - i * 1.96, i % 4, i, 1.19)
    }
    for (let i = 0; i < 25; i++) {
      const x = -19 + ((i * 17) % (end + 18))
      tree(x, -82 - ((i * 13) % 9), i, 1.29)
      if (i % 2 === 0) tree(x, 33 + ((i * 23) % 13), i, 1.49)
      if (i % 3) tree(-36 - ((i * 19) % 9), -16 - i * 2.41, i, 1.32)
      if (i % 3 === 2) tree(end + 11, -9 - 2.28 * i, i, 1.39)
    }
    for (let i = 0; i < 41; i++) {
      const x = -19 + i * 1.54
      if (Math.abs(x) > 5) place('plant.rosette', x, -5.52, i % 4, i, 1.17)
      if (i % 9 < 6 && Math.abs(x) > 6 && Math.abs(x - 14) > 9)
        place('plant.rosette', x, 6.35, i % 4, i, 1.12)
    }
    for (const [i, [x, z]] of (
      [
        [39, 8],
        [42, 13],
        [35, 14],
        [-12, 22],
        [-16, 23],
        [-22, 25],
        [-8, 20],
        [-15, -13],
        [-14, -26],
        [-18, -48],
        [-18, -61],
        [42, -55],
        [43, -47],
        [-44, 38],
        [-44, 29],
        [-53, 17],
        [-57, -2],
        [-51, -4],
        [-57, 6],
        [-57, 12],
        [-49, 32],
      ] as Point[]
    ).entries()) {
      if (!set || x < 35 || z > 0) tree(x, z, i, 1.18)
    }
    character(
      subject === raptor ? raptor : dilo,
      12,
      -36,
      subject === raptor ? -0.521 : -0.264,
      'walk',
      subject === raptor ? 0.06 : 0.089,
      0,
      3.4,
    )
    if (set) character(raptor, 60, -36, -0.579, 'run', 0.18, 0, 3.4)
    character(detail, -16, 3.89, 0.638, 'wave', 0.855, 0, scale)
    character(detail, -20.15, 5.8, 1.234, 'wait', 0.83, 1, scale)
    character(keeper, -1.3, -7.53, 2.64, 'interact', 0.8, 0, scale)
    character(keeper, 2.87, -5.52, -0.63, 'walk', 0.97, 0, scale)
    character(keeper, 7.91, 13.12, 1.64, 'idle', 0, 0, scale)
    for (const [i, [x, z]] of (
      [
        [10, 9],
        [14.61, 9],
        [18.21, 9.43],
        [12.08, 12.62],
        [16.96, 12.66],
        [19.42, 14.7],
        [10.69, 16.17],
      ] as Point[]
    ).entries())
      character(compy, x, z, -0.71 + 0.18 * Math.cos(i), 'walk', i * 0.19, 0, 3.4)
  }
  const observer = camera(16 / 9)
  const distance = ([x, y, z]: Light) => observer.position.distanceToSquared(new T.Vector3(x, y, z))
  lamps.sort((a, b) => distance(a) - distance(b))
  const bounds = new T.Box3()
  const scenery = batchCopies(
    still.filter(
      ({ asset }) => !night || bounds.setFromObject(asset.root).distanceToPoint(observer.position) < 34,
    ),
  )
  const small = batchPack(pack)
  const moving = [small.root, ...actors.map((a) => a.root)]
  scene.add(scenery.root, ...moving)
  const shadows = night ? undefined : shadowPass([scenery.root])
  const mobile = night ? undefined : shadowPass(moving)
  if (shadows && mobile) scene.add(shadows.mesh, mobile.mesh)
  return (t: number) => {
    const w = innerWidth / (pair ? 2 : 1),
      h = innerHeight / (six ? 2 : 1)
    renderer.setPixelRatio(night ? 1 : Math.min(devicePixelRatio, 1.5))
    renderer.setSize(night ? Math.round(((six ? 90 : 180) * w) / h) : w, night ? (six ? 90 : 180) : h, false)
    for (const pose of live) pose(t)
    small.update()
    mobile?.update()
    const size = renderer.getDrawingBufferSize(new T.Vector2())
    shop.setLights({
      sun: [-0.49, 0.55, 0.71],
      eye: 0.72,
      lamps,
      fog: [10, 34],
      viewport: [size.x, size.y],
      time: t,
    })
    renderer.render(scene, camera(w / h))
    const { calls, triangles } = renderer.info.render
    return { calls, triangles, textureBytes: shop.bytes }
  }
}
const scenes =
  pair || six
    ? [picture('builder'), picture('breach')]
    : [picture(tunnel || truce || view.endsWith('-breach') ? 'breach' : 'builder')]
function frame() {
  const scene = { calls: 0, triangles: 0, textureBytes: 0 }
  for (const render of scenes) {
    const result = render(time)
    scene.calls += result.calls
    scene.triangles += result.triangles
    scene.textureBytes += result.textureBytes
  }
  Object.assign(window, { __stats: { ...scene, scene } })
}
frame()
window.__viewerReady = true
addEventListener('resize', frame)
addEventListener('keydown', ({ key }) => {
  if (key === 'ArrowRight' || key === 'ArrowLeft') {
    time = Math.max(0, time + (key === 'ArrowRight' ? 0.05 : -0.05))
    frame()
  }
})
