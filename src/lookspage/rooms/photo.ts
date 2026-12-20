import * as T from 'three'
import { farShapes } from '../../game/fp/actors.ts'
import { getAsset } from '../../assets/registry.ts'
import { assetSpec, type AssetName } from '../../contract/asset-names.ts'
import type { AssetInstance } from '../../contract/assets.ts'
import {
  flankDarts,
  hatchSight,
  keyRing,
  lookStock,
  shadowPass,
  worldLights,
  type V,
} from '../../assets/looks/brochure/index.ts'
import { islandPiece } from '../../assets/looks/brochure/island/index.ts'
import { isoPictureCamera } from '../../gfx/rigs/iso.ts'
import { NIGHT_PRINT as P } from '../../core/data/look.ts'
import { createHeldOverWorld } from '../../game/fp/held.ts'
import { createNightPrint } from '../../game/scene/print.ts'
import { createNightAir, createNightLight } from '../../game/scene/night.ts'
import { daylight, views } from './views.ts'

const renderer = new T.WebGLRenderer({ preserveDrawingBuffer: true })
const print = createNightPrint(renderer)
print.fit(320, P.rows)
const light = createNightLight(print.viewport, [])
const camera = new T.PerspectiveCamera(P.fovDegrees, 16 / 9, P.near, P.far)
const pi = Math.PI
const shapes = farShapes()
let day: T.WebGLRenderer
function noon(half: number) {
  day ??= new T.WebGLRenderer({ preserveDrawingBuffer: true, antialias: true, stencil: true })
  day.setSize(1280, 800)
  const s = new T.Scene(),
    owned: AssetInstance[] = []
  s.background = new T.Color('#20b9cc')
  function put(a: AssetInstance, x: number, z: number, y = 0.04) {
    owned.push(a)
    a.root.position.set(x, y, z)
    s.add(a.root)
    return a
  }
  function add(name: AssetName, x: number, z: number, v = 0) {
    return put(getAsset(name, assetSpec(name).size, v, 'builder'), x, z)
  }
  const far = half > 500
  if (half === 200 || far) {
    const n = far ? 3 : 1
    for (let i = -n; i <= n; i++)
      for (let j = -n; j <= n; j++) {
        const x = i * 360,
          z = j * 240
        put(islandPiece('ground', { zone: 29 + i + 8 * j, far, clear: [[-100, -60, 260, 150]] }), x, z, 0)
        put(islandPiece('pen', { species: 'triceratops', far }), x - 62, z)
        put(islandPiece('station', { far }), x + 70, z)
        for (const u of [-10, 90]) add('prop.mast', x + u, z - 8, far ? 82 : 81)
      }
  } else {
    add('ground.park', 0, 0)
    add('building.lab', -10, -8)
    add('station.security', 36, 0).setPose('staffed', 0)
    for (const x of [2, 41]) add('prop.mast', x === 2 ? 7 : x, -4, half > 100 ? 81 : 0)
    if (half > 100)
      for (const x of [-120, -46, 132]) {
        add('building.lab', x, -77)
        add('prop.mast', x + 16, -73, 81)
        for (const z of [0, 48, 96]) {
          add('station.security', x, z).setPose('staffed', 0)
          add('prop.mast', x + 7, z, 81)
        }
      }
    for (let i = -6; i <= 6; i++) {
      add('ground.path', i * 24, 10, 10)
      add('plant.areca', i * 14, 21, i + 8)
      add('fence.wire', i * 8, 16)
    }
  }
  const h = (half * 1.6) / Math.SQRT2
  const eye = isoPictureCamera({ min: { x: -h, z: -h }, max: { x: h, z: h } }, 1.6, 0)
  const shadow = shadowPass(owned.map((a) => a.root))
  s.add(shadow.mesh)
  lookStock('builder').setLights({ sun: [-0.49, 0.55, 0.71], time: 1 })
  day.render(s, eye)
  const data = day.domElement.toDataURL()
  shadow.dispose()
  owned.forEach((a) => a.dispose())
  return { data, costs: [{ triangles: day.info.render.triangles, calls: day.info.render.calls }] }
}

function photograph(name: string) {
  if (daylight[name]) return noon(daylight[name])
  const [cols, rows] = views[name]!
  const page = document.createElement('canvas')
  page.width = cols * 320
  page.height = rows * P.rows
  const ctx = page.getContext('2d')!,
    costs = []
  const scene = new T.Scene(),
    air = createNightAir(scene)
  camera.clear()
  camera.up.set(0, 1, 0)
  scene.add(camera)
  const held = createHeldOverWorld()
  const owned: AssetInstance[] = []
  function add(asset: AssetName, x = 0, z = 0, v = 0, yaw = 0, y = 0) {
    const a = getAsset(asset, assetSpec(asset).size, v, 'breach')
    scene.add(a.root)
    a.root.position.set(x, y, z)
    a.root.rotation.y = yaw
    owned.push(a)
    return a
  }
  function eye(x: number, z: number, target: V, y = 1.65) {
    camera.position.set(x, y, z)
    camera.lookAt(...target)
  }
  const interior = ['glass', 'room', 'close'].includes(name)
  air.rain.visible = !interior
  let pose: (i: number) => void
  if (!interior) add('ground.park', 0, 0, 0, 0, -0.03)
  if (name === 'sleep' || name === 'stumble' || name === 'holders') {
    const small = ['animal.velociraptor', 'animal.dilophosaurus'] as const
    const large = ['animal.triceratops', 'animal.apex'] as const
    const actors = (name === 'stumble' ? large : small).map((asset) => {
      const a = add(asset),
        dead = name === 'sleep' ? add(asset) : null
      if (name !== 'holders') flankDarts(a, asset, name === 'stumble' ? 3 : 1, -1)
      return { asset, a, dead }
    })
    pose = (i) => {
      const row = Math.floor(i / cols),
        col = i % cols
      const radius = row >= 2 ? 24 : 12
      eye(0, radius, [0, name === 'stumble' ? 1.93 : name === 'sleep' ? 0.76 : 1.2, 0])
      for (const [j, { asset, a, dead }] of actors.entries()) {
        a.root.visible = j === row % 2
        if (dead) dead.root.visible = a.root.visible
        if (!a.root.visible) continue
        for (const part of [a, dead]) {
          if (!part) continue
          const { root } = part
          const angle = dead ? Math.asin((j === 0 ? 2.04 : 3.48) / radius) * (part === dead ? 1 : -1) : 0
          root.position.set(radius * Math.sin(angle), 0, radius * (1 - Math.cos(angle)))
          root.rotation.y = (name === 'holders' && col === 2 ? 0.58 : 1.28) - angle
          const clip =
            part === dead
              ? 'death'
              : name === 'sleep'
                ? col < 2
                  ? 'dartFall'
                  : 'sleep'
                : name === 'stumble'
                  ? 'stumble'
                  : (['walk', 'listen', 'turnCall', 'sniff', 'guardHatch'] as const)[col]!
          const t =
            part === dead
              ? 0
              : name === 'sleep'
                ? [0.25, 3, 0, 1][col]!
                : name === 'stumble'
                  ? [0.005, 0.12, 0.57, 0.81][col]! * part.clipLength(clip)
                  : [0.07, 0.49, 0.4, 0.61, 0.6][col]!
          part.setPose(clip, t)
          shapes.place(
            {
              key: asset + j,
              asset,
              at: root.position,
              facing: root.rotation.y,
              scale: 1,
              clip,
              clipTime: t,
              length: null,
              tint: 'none',
            },
            part,
            camera.position,
            true,
          )
        }
      }
    }
  } else if (name === 'glass') {
    const caps = [1, 2, 3, 4].map((v) => add('zone.hatch', 0, 0, v))
    camera.position.set(...hatchSight.eye)
    camera.up.set(...hatchSight.up)
    camera.lookAt(...hatchSight.target)
    pose = (i) => caps.forEach((a, j) => (a.root.visible = j === i))
  } else if (name === 'room' || name === 'close') {
    add('zone.floor')
    for (const sign of [-1, 1]) {
      for (let x = -10; x <= 10; x += 4) {
        if (sign > 0 && [-6, 2, 10].includes(x)) continue
        add('zone.wall', x, sign * 10, 0, sign > 0 ? pi : 0)
      }
      for (let z = -8; z <= 8; z += 4) {
        if (sign > 0 && Math.abs(z) < 7) continue
        add('zone.wall', 12 * sign, z, 0, (-pi * sign) / 2)
      }
    }
    for (const [x, v] of [
      [-6, 205],
      [2, 204],
      [10, 202],
    ] as const) {
      add('zone.mouth', x, 13, v, pi)
      add('zone.ladder', x, 15.56, 0, pi)
    }
    const panel = add('zone.panel', 1, -9.18),
      bay = add('zone.bay', 15, 0, 0, -pi / 2)
    add('zone.rack', -4, -9.32)
    const angles: [number, number, V][] =
      name === 'room'
        ? [
            [2, 14.1, [1, 1.52, -9]],
            [0, 0, [1, 1.68, -9]],
            [0, 0, [-4, 1.49, -9]],
            [0, 0, [15, 1.56, 0]],
          ]
        : [
            [1, -5.32, [1, 1.75, -9]],
            [1, -5.32, [1, 1.75, -9]],
            [-4, -6.15, [-4, 1.53, -9.2]],
            [8, 0, [15, 1.58, 0]],
            [1, -1, [1, 2.16, 10]],
            [2, 9, [2, 2.4, 15]],
          ]
    pose = (i) => {
      eye(...angles[name === 'room' ? i >> 1 : i]!)
      panel.setPose(i % 2 ? 'dead' : 'on', 0)
      bay.setPose('idle', 0.94)
    }
  } else if (name === 'white') {
    add('prop.mast')
    for (const d of [20, 80, 200])
      for (let j = -5; j <= 5; j++) {
        const tree = add(j % 2 ? 'plant.areca' : 'plant.sea-almond', j * 4.6 + 0.5, d - 22 + Math.sin(j) * 4, j + 6)
        tree.root.scale.setScalar(d === 20 ? 0.86 : d === 80 ? 0.73 : 0.43)
      }
    pose = (i) => eye(0, [200, 80, 20][i]!, [0, i === 2 ? 17 : 14, 0])
  } else if (name === 'wicket' || name === 'inside') {
    const gate = add('gate.wicket', 0, 0, 205)
    for (let i = -7; i <= 7; i++) if (i) add('fence.wire', 8 * i)
    for (const x of [-16, -8, 5, 15]) add('plant.areca', x, -8)
    pose = (i) => {
      const back = name === 'inside'
      const d = back ? 6 : [40, 20, 6][i % 3]!,
        a = back ? 0.4 : i % 3 === 2 ? 0.52 : 1.01
      eye(-Math.sin(a) * d, Math.cos(a) * d * (back ? -1 : 1), [0, 1.46, 0])
      gate.root.userData.swing = back ? 1 : -1
      gate.setPose(['closed', 'open', 'bent'][back ? i : Math.floor(i / 3)]!, 1)
    }
  } else {
    const hatch = add('zone.hatch')
    for (let i = -4; i <= 4; i++) {
      add('fence.wire', i * 8, -4)
      if (i) add('plant.sea-almond', i * 6.4, -6, i + 5)
      for (const s of [-1, 1]) add('fence.wire', s * 18, i * 8 + 14, 0, pi / 2)
    }
    for (const x of [-5, 6]) for (const z of [2, 11, 22]) add('plant.rosette', x, z, 2)
    if (name === 'gun') {
      const grip = (key: AssetName, v: number) => {
        const a = add(key, 0, 0, v)
        camera.add(a.root)
        light.apply(a.root, key)
        held.over(a.root)
        return a
      }
      const pair = [grip('fp.hands', 8), grip('fp.dart', 0)]
      eye(0, 12, [0, 1, 0])
      pose = (i) => {
        const clip = i === 0 ? 'idle' : i === 1 ? 'raise' : i === 7 ? 'empty' : 'fire'
        for (const a of pair) a.setPose(clip, [0, 0.29, 0.067, 0.38, 0.94, 1.32, 2, 0][i]!)
      }
    } else
      pose = (i) => {
        if (name === 'keys' && i >= 3) eye(-3, 6, [-4, 1.62, -2])
        else if (name === 'rain') eye(0, [30, 12, 6][i]!, [0, 0.91, 0])
        else eye(0.14, 1.85, [0, 0.72, 0.19], name === 'wheel' && i === 5 ? 1 : 1.65)
        if (name === 'wheel' && i === 3) eye(1.82, 1.07, [0, 0.61, 0.19], 1)
        if (name === 'wheel')
          hatch.setPose(i === 3 || i === 4 ? 'open' : 'turn', [0, 0.5, 1, hatchSight.listen, 1, 0][i]!)
      }
  }
  for (let i = 0; i < cols * rows; i++) {
    pose(i)
    const time = 8.4
    air.update(time)
    light.frame(
      [],
      [],
      camera.position,
      time,
      owned.flatMap((a) => (a.root.visible ? worldLights(a.root) : [])),
      { interior },
    )
    print.render(scene, camera)
    costs.push({ ...print.cost })
    const x = (i % cols) * 320,
      y = Math.floor(i / cols) * P.rows
    ctx.drawImage(renderer.domElement, x, y)
    if (name === 'keys') keyRing(ctx, x + (i < 3 ? 235 : 295), y + (i < 3 ? 91 : 24), i < 3 ? 'E' : 'M', (i % 3) / 2)
  }
  air.dispose()
  held.dispose()
  owned.forEach((a) => a.dispose())
  return { data: page.toDataURL(), costs }
}

window.roomPrint = photograph
declare global {
  interface Window {
    roomPrint: typeof photograph
  }
}
