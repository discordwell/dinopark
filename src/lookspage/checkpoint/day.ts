import * as T from 'three'
import { getAsset } from '../../assets/registry.ts'
import { assetSpec, type AssetName } from '../../contract/asset-names.ts'
import { lookStock, shadowPass } from '../../assets/looks/brochure/index.ts'
import { applyIso, createIsoCamera, stepFor } from '../../gfx/rigs/iso.ts'
import { PLAN_LOOK } from '../../core/data/planLook.ts'

export const dayW = 1280,
  dayH = 800
export function daySize(view: string) {
  return view === 'surveyDay' ? ([256, 160] as const) : ([dayW, dayH] as const)
}
let renderer: T.WebGLRenderer
export function daylight(view: string, t: number) {
  renderer ??= new T.WebGLRenderer({ antialias: true, stencil: true, preserveDrawingBuffer: true })
  renderer.setSize(dayW, dayH)
  const scene = new T.Scene(),
    camera = createIsoCamera()
  const owned: ReturnType<typeof getAsset>[] = []
  function put(name: AssetName, x: number, z: number, variant = 0, clip = '', y = 0) {
    const a = getAsset(name, assetSpec(name).size, variant, 'builder')
    a.root.position.set(x, y, z)
    if (clip) a.setPose(clip, 0)
    owned.push(a)
    scene.add(a.root)
    return a
  }
  put('ground.park', 0, 0, 0, '', -0.03)
  for (let i = 0; i < (view === 'deskDay' ? 9 : 7); i++) {
    const sign = i % 2 ? 1 : -1
    put('plant.sea-almond', sign * (10 + (i % 4) * 4), i * 7 - 31, i)
    put('plant.meadow', -sign * (16 + (i % 3) * 4), i * 13 - 49, i)
  }
  const survey = view === 'surveyDay'
  const variant = survey ? 81 : 0
  if (view === 'deskDay' || (survey && t > 0)) {
    put('opening.tunnel', -4, -13.5)
    put('opening.door', -4, -1.5, 0, 'open')
    put('opening.dome', -4, -33.5, 0, 'idle')
    put('station.checkpoint', 0, 0, variant)
    for (const z of [10.5, 34.5]) put('ground.path', -4, z, 5, '', 0.04)
    for (const z of [4, 18]) put('prop.lamp', -9.7, z)
    put('plant.areca', 4, -2.8)
    put('plant.heliconia', 3.1, -1)
  } else {
    put('ground.drive', 0, -104, 1).root.rotation.y = Math.PI
    put('ground.forecourt', 0, 40).root.rotation.y = Math.PI
    put('gate.site', 0, 59.5).root.rotation.y = Math.PI
    put('gate.containment', 0, 0, variant, survey || t > 0 ? 'closed' : 'open')
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) put('fence.heavy', s * (16 + i * 8), 0)
  }
  applyIso(camera, { target: { x: -1, z: 0 }, step: stepFor(Math.abs(t)) }, dayW / dayH)
  const pass = shadowPass([scene])
  scene.add(pass.mesh)
  lookStock('builder').setLights({ sun: [...PLAN_LOOK.kitSun], time: 1 })
  renderer.render(scene, camera)
  const { triangles, calls } = renderer.info.render
  pass.dispose()
  for (const a of owned) a.dispose()
  return { canvas: renderer.domElement, triangles, calls }
}
