import * as T from 'three'
import { assetSpec, type AssetName } from '../../contract/asset-names.ts'
import { getAsset } from '../../assets/registry.ts'
import { batchCopies, lookStock, type Light } from '../../assets/looks/brochure/index.ts'
import { NIGHT_PRINT as P, RAIL_CAP as cap } from '../../core/data/look.ts'
import { createRailCap } from '../../game/scene/railCap.ts'
import { createNightPrint } from '../../game/scene/print.ts'
import { createNightLight } from '../../game/scene/night.ts'
import type { View } from './views.ts'

const renderer = new T.WebGLRenderer({ preserveDrawingBuffer: true })
const print = createNightPrint(renderer)
print.fit(320, P.rows)
const camera = new T.PerspectiveCamera(P.fovDegrees, 16 / 9, P.near, P.far)
const sky = lookStock('breach').atmosphere()

function stage() {
  const scene = new T.Scene()
  scene.add(sky)
  const light = createNightLight(print.viewport, [])
  const lamps: Light[] = []
  const owned: ReturnType<typeof getAsset>[] = []
  function put(name: AssetName, x: number, z: number, variant = 0, y = 0) {
    const a = getAsset(name, assetSpec(name).size, variant, 'breach')
    a.root.position.set(x, y, z)
    scene.add(a.root)
    owned.push(a)
    return a
  }
  function draw(t = 0, interior = false) {
    light.frame([], [], camera.position, 8 + t, lamps, { interior })
    print.render(scene, camera)
  }
  function dispose() {
    light.dispose()
    for (const a of owned) a.dispose()
  }
  return { scene, light, lamps, put, draw, dispose }
}

function bank(d: number, view: number, old: boolean) {
  const { scene, light, put, draw, dispose } = stage()
  const along = view === 1, corner = view === 2, gap = view === 3
  const angle = along ? 1.02 : corner ? Math.PI / 4 : 0
  camera.position.set(d * Math.sin(angle), 1.65, d * Math.cos(angle))
  camera.lookAt(0, .87, 0)
  put('ground.park', 0, 0, 0, -.03)
  for (const x of [-24, 0, 24]) put('ground.water', x, -12.4, 10)
  if (corner) for (const z of [12, 36]) put('ground.water', -12.4, z, 5)
  if (gap) for (const z of [-12, 12, 36]) put('ground.path', 0, z, 5, .014).root.scale.x = .5
  put('plant.areca', 10, -1)
  put('plant.heliconia', 8.2, .7, 1)
  const spans = corner ? [[0, 0, 36, 0], [0, 0, 0, 36]] :
    gap ? [[-36, 0, -2, 0], [2, 0, 36, 0]] : [[-36, 0, 36, 0]]
  const runs = spans.map(([x, z, u, v]) => ({ a: { x: x!, z: z! }, b: { x: u!, z: v! } }))
  const mesh = old && createRailCap(runs.map(({ a, b }) => ({
    a, b, y: cap.tops.water, across: cap.across, posts: cap.waterPosts,
  })))
  const copies: Parameters<typeof batchCopies>[0][number][] = []
  function piece(x: number, z: number, variant: number, yaw = 0) {
    const asset = put('prop.rail.bank', x, z, variant)
    scene.remove(asset.root)
    asset.root.rotation.y = yaw
    copies.push({ key: 'bank/' + variant, asset })
  }
  if (mesh) {
    const original = mesh.material as T.Material
    light.apply(mesh, mesh.name)
    scene.add(mesh)
    original.dispose()
  } else {
    for (const { a, b } of runs) {
      const length = Math.hypot(b.x - a.x, b.z - a.z)
      const yaw = Math.atan2(a.z - b.z, b.x - a.x)
      for (let i = 1; i < length; i += 2) piece(a.x + i * Math.cos(yaw), a.z - i * Math.sin(yaw), 0, yaw)
      if (!corner) piece(a.x, a.z, 1)
      piece(b.x, b.z, 1)
    }
    if (corner) piece(0, 0, 2)
  }
  const batch = batchCopies(copies)
  scene.add(batch.root)
  draw()
  if (mesh) mesh.geometry.dispose()
  batch.dispose()
  dispose()
}

function strip({ d }: View) {
  const page = document.createElement('canvas')
  page.width = 320 * 8
  page.height = P.rows
  const ctx = page.getContext('2d')!
  for (let i = 0; i < 8; i++) {
    bank(d, i >> 1, i % 2 === 0)
    ctx.drawImage(renderer.domElement, i * 320, 0)
  }
  return page.toDataURL()
}
window.nightStrip = strip
declare global { interface Window { nightStrip: typeof strip } }
