import { daySize, daylight } from './day.ts'
import * as T from 'three'
import { getAsset } from '../../assets/registry.ts'
import { assetSpec, type AssetName } from '../../contract/asset-names.ts'
import {
  lookStock,
  arrivalPieces,
  checkpointEye,
  worldLights,
  rifleRound,
  pistolRound,
  foldedMap,
  pencilBearing,
  pencilPlace,
  type Light,
  type Projection,
} from '../../assets/looks/brochure/index.ts'
import { NIGHT_PRINT as P, MAP_FACE, BRASS } from '../../core/data/look.ts'
import { createNightPrint } from '../../game/scene/print.ts'
import { createHeldOverWorld } from '../../game/fp/held.ts'
import { brassPlaces } from '../../game/fp/brass.ts'
import { parkPicture } from '../../game/builder/parkPicture.ts'
import { layout, site } from '../back/layout.ts'
import { views } from './views.ts'

const renderer = new T.WebGLRenderer({ preserveDrawingBuffer: true })
const print = createNightPrint(renderer)
const stock = lookStock('breach')
const w = 320,
  h = 180
print.fit(w, h)
function page(width: number, height: number) {
  const c = document.createElement('canvas')
  c.width = width
  c.height = height
  const ctx = c.getContext('2d')!
  ctx.imageSmoothingEnabled = false
  return ctx
}
const map = page(...MAP_FACE.sheet),
  face = page(...MAP_FACE.pixels)
const texture = new T.CanvasTexture(map.canvas)
texture.colorSpace = T.SRGBColorSpace
texture.minFilter = texture.magFilter = T.NearestFilter
texture.generateMipmaps = false
const material = new T.MeshBasicMaterial({ map: texture, toneMapped: false })
let plan: ReturnType<typeof parkPicture>
function picture(index: number, swatch = false, marked: boolean | 'lesson' | 'ground' = true) {
  if (!plan) {
    const { entities, meadow } = layout('park')
    entities.push(...arrivalPieces(144, 480, 'builder', 1))
    // Current parks use the shelter's deck for the printed airfield.
    for (const [asset, x, z, clip] of [
      ['building.strongpoint', 552, 132, 'closed'],
      ['opening.tunnel', 296, 210, null],
      ['station.checkpoint', 300, 223.5, null],
      ['station.security', 540, 372, null],
      ['gate.containment', 144, 544, 'open'],
    ] as const)
      entities.push({
        ...entities[0]!,
        key: asset,
        asset,
        at: { x, y: 0, z },
        facing: asset === 'gate.containment' ? Math.PI : 0,
        variant: asset === 'gate.containment' || asset === 'station.checkpoint' ? 81 : asset === 'station.security' ? 12 : 0,
        clip,
        scale: asset === 'station.security' ? (24 * 0.86 * 0.8) / 6.85 : 1,
        length: null,
      })
    plan = parkPicture(
      renderer,
      { site, entities: entities.filter((e) => !e.asset.startsWith('animal.')), meadow },
      { width: 976, height: 602 },
    )
  }
  const [w, h] = MAP_FACE.pixels,
    [sw, sh] = MAP_FACE.sheet,
    m = MAP_FACE.margin
  face.fillStyle = MAP_FACE.paper
  face.fillRect(0, 0, w, h)
  face.drawImage(plan.canvas, 24, 72, 820, 505, m, m, w - m * 2, h - m * 2)
  map.drawImage(face.canvas, 0, 0, sw, sh)
  let at: Projection = (x, z) => {
    const { u, v } = plan.toPicture(x, z)
    return [
      ((m + ((u * 976 - 24) * (w - 2 * m)) / 820) * sw) / w,
      ((m + ((v * 602 - 72) * (h - 2 * m)) / 505) * sh) / h,
    ]
  }
  if (swatch) {
    const g = MAP_FACE.ground
    map.fillStyle = [g.meadow, g.walk, g.water, g.pen, g.building, g.forest, g.road][Math.floor(index / 3)]!
    map.fillRect(15, 15, 162, 92)
    const iso = at,
      [ox, oy] = iso(0, 0)
    at = (x, z) => {
      const [u, v] = iso(x, z)
      return [62 + u - ox, 61 + v - oy]
    }
  }
  const i = index % 3
  if (marked === 'ground') {
    // Rotate the same four symbols over the five real features. Frame 0 is
    // left clean so the actual bearing centre can be checked against the crop.
    const features = [
      [180, 36],
      [252, 228],
      [612, 396],
      [444, 156],
      [144, 456],
    ] as const
    if (index) {
      const feature = (n: number): readonly [number, number] => features[(index - 1 + n) % features.length]!
      const [x, z] = feature(0)
      pencilBearing(map, at, { x, z, yaw: -0.3, radius: 12, halfAngle: 30 })
      pencilPlace(map, ...at(...feature(1)), 'go')
      pencilPlace(map, ...at(...feature(2)), 'done')
      pencilPlace(map, ...at(...feature(3)), 'ammo', 21)
    }
  } else if (marked) {
    pencilPlace(map, ...(swatch ? ([136, 34] as const) : at(552, 132)), 'go')
    pencilPlace(
      map,
      ...(swatch ? ([136, 61] as const) : marked === 'lesson' ? at(144, 544) : at(132, 402)),
      marked === 'lesson' ? 'go' : 'done',
    )
    if (marked !== 'lesson') pencilPlace(map, ...(swatch ? ([136, 88] as const) : at(540, 372)), 'ammo', 21)
    pencilBearing(map, at, {
      x: swatch ? 0 : 300,
      z: swatch ? 0 : marked === 'lesson' ? 226 : 228,
      yaw: marked === 'lesson' ? -0.07 : swatch ? -0.34 : [0.61, -0.34, -1.85][i]!,
      radius: [60, 12, 3][i]!,
      halfAngle: [90, 30, 8][i]!,
    })
  }
  texture.needsUpdate = true
  return material
}

function photograph(view: string, t: number) {
  if (view.endsWith('Day')) return daylight(view, t)
  const ctx = page(w, h)
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(P.fovDegrees, w / h, P.near, P.far)
  const hand = new T.Group(),
    held = createHeldOverWorld()
  scene.add(camera, stock.atmosphere())
  camera.add(hand)
  camera.position.y = 1.65
  const lamps: Light[] = []
  const own: { dispose(): void }[] = []
  function put(name: AssetName, x = 0, z = 0, clip = '', variant = 0, yaw = 0, y = 0, seconds = 0) {
    const a = getAsset(name, assetSpec(name).size, variant, 'breach')
    a.root.position.set(x, y, z)
    a.root.rotation.y = yaw
    if (clip) a.setPose(clip, seconds)
    if (name.startsWith('fp.')) hand.add(a.root)
    else scene.add(a.root)
    lamps.push(...worldLights(a.root))
    own.push(a)
    return a
  }
  function weapon(clip: string, seconds = 0, rifle = false) {
    put('fp.hands', 0, 0, clip, rifle ? 0 : 4, 0, 0, seconds)
    put(rifle ? 'fp.rifle' : 'fp.pistol', 0, 0, clip, 0, 0, 0, seconds)
  }
  function paper(index: number, clip = 'idle', seconds = 0.5) {
    const a = put('fp.map', 0, 0, clip, 1, 0, 0, seconds)
    const face = a.root.getObjectByName('face') as T.Mesh
    face.material = picture(index, view === 'surfaces' || view === 'edges', view === 'ground' ? 'ground' : true)
  }
  put('ground.park', 0, 0, '', 0, 0, -0.025)
  if (view === 'barrier') {
    camera.position.set(0, 1.65, Math.abs(t) + 0.72)
    camera.lookAt(0, 3.52, 0)
    put('ground.drive', 0, -104, '', 1, Math.PI)
    put('ground.forecourt', 0, 40, '', 0, Math.PI)
    put('gate.containment', 0, 0, t > 0 ? 'closed' : 'open')
    for (const s of [-1, 1]) {
      for (let i = 0; i < 2; i++) put('fence.heavy', s * (16 + i * 8), 0)
      put('plant.areca', s * 10, 4)
    }
    weapon('idle')
  } else if (view === 'wrecks') {
    const x = Math.abs(t) === 8 ? (t > 0 ? -7.5 : 7.5) : 0
    camera.position.set(x, 1.65, Math.abs(t))
    camera.lookAt(x + (x > 0 ? 0.82 : x < 0 ? -0.61 : 0), 1.41, 0)
    put('vehicle.helicopter-wreck', -7.5, 0, '', 0, 1.09)
    put('vehicle.helicopter-wreck', 7.5, 0, '', 1, -1.19)
    weapon('idle')
  } else if (view === 'desk' || view === 'takePistol' || view === 'takeMap') {
    put('opening.tunnel', -4, -13.5)
    put('opening.door', -4, -1.5, 'open')
    put('station.checkpoint')
    put('ground.path', -4, 10.5, '', 5)
    put('plant.areca', 4, -2.8)
    put('plant.heliconia', 3.1, -1)
    if (view === 'desk') {
      camera.position.set(0, 1.65, t + 1.5)
      camera.lookAt(-t * 0.125, 2.46, 0)
      const gun = put('fp.pistol', 0, 0, 'takePistol')
      scene.add(gun.root)
      gun.root.position.set(...checkpointEye('takePistol', 0))
    } else {
      camera.position.set(...checkpointEye(view, t))
      weapon(view, t)
    }
    const paperModel = put('fp.map', 0, 0, 'takeMap', 1, 0, 0, view === 'takeMap' ? t : 0)
    const face = paperModel.root.getObjectByName('face') as T.Mesh
    face.material = picture(2, false, view === 'takeMap' && t >= 1.18 ? 'lesson' : false)
    if (view !== 'takeMap') {
      scene.add(paperModel.root)
      paperModel.root.position.set(...checkpointEye('takeMap', 0))
    }
  } else {
    for (const z of [0, -24]) put('ground.path', 0, z, '', 5)
    for (const s of [-1, 1]) {
      put('prop.lamp', s * 6, -10, 'on')
      put('plant.areca', s * 8.9, -13, '', 3, s * 2)
      put('plant.heliconia', s * 6.8, -9, '', 1)
      put('plant.rosette', s * 6.3, -6, '', 4)
      put('fence.electric', s * 12, -16, 'dead', 0, 1.57)
    }
    put('station.security', -1, -20, 'staffed', 106)
    put('prop.bench', -4.6, -6, '', 0, 1.5)
    camera.rotation.x = -0.065
    if (view === 'pistol') {
      weapon(['idle', 'idle', 'aim', 'fire', 'empty', 'lower'][t]!, t === 5 ? 0.3 : 0, t === 0)
      if (t === 5) paper(1)
    } else if (view === 'raise') {
      weapon('lower', T.MathUtils.clamp(t - 0.1, 0, 0.3))
      paper(1, 'idle', t)
    } else paper(view === 'edges' ? t + 15 : t)
  }
  held.over(hand)
  stock.setLights({ ...P.lighting, lamps: lamps.slice(0, 16), time: 8, viewport: [w, h] })
  print.render(scene, camera)
  const { triangles, calls } = print.cost
  ctx.drawImage(renderer.domElement, 0, 0)
  if (view === 'pistol' && t !== 5) {
    const live = [6, 7, 4, 3, 0][t]!
    const slots = brassPlaces(t === 0 ? 12 : 7)
    const y = h - BRASS.bottom - 17
    ctx.fillStyle = 'rgba(3,7,7,.72)'
    ctx.fillRect(BRASS.left, y, slots.at(-1)!.x + 7, 17)
    slots.forEach((p, i) => (t === 0 ? rifleRound : pistolRound)(ctx, BRASS.left + p.x, y + p.y, i < live))
    if (t === 1) foldedMap(ctx, w - 42, 5)
  }
  for (const a of own) a.dispose()
  held.dispose()
  return { canvas: ctx.canvas, triangles, calls }
}

export function sheet(view: string) {
  const { columns, frames } = views[view]!
  const [cw, ch] = view.endsWith('Day') ? daySize(view) : [w, h]
  const ctx = page(columns * cw, (frames.length / columns) * ch)
  const costs = frames.map((t, i) => {
    const { canvas, triangles, calls } = photograph(view, t)
    // The survey keeps a native centre crop of the builder frame.
    ctx.drawImage(
      canvas,
      (canvas.width - cw) / 2,
      (canvas.height - ch) / 2,
      cw,
      ch,
      (i % columns) * cw,
      Math.floor(i / columns) * ch,
      cw,
      ch,
    )
    return { t, triangles, calls }
  })
  return { data: ctx.canvas.toDataURL(), costs }
}
