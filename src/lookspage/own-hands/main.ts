import * as T from 'three'
import { getAsset } from '../../assets/registry.ts'
import { assetSpec, type AssetName } from '../../contract/asset-names.ts'
import { lookStock, worldLights } from '../../assets/looks/brochure/index.ts'
import { createOwnHands } from '../../assets/looks/brochure/ownHands.ts'
import { NIGHT_PRINT as P } from '../../core/data/look.ts'
import { createHeldOverWorld } from '../../game/fp/held.ts'
import { createNightPrint } from '../../game/scene/print.ts'
import { createNightLight } from '../../game/scene/night.ts'
import { REST, STATES } from './states.ts'

// lane/no-screen: the night's own hands (src/assets/looks/brochure/ownhands) in the night's own print and light, a frame a state,
// against a dark walk with a lamp 7 m off (`?dark` without it). tools/look/own-hands.ts saves the sheet.
const renderer = new T.WebGLRenderer({ preserveDrawingBuffer: true })
const print = createNightPrint(renderer)
const [w, h] = [320, P.rows]
print.fit(w, h)
const light = createNightLight(print.viewport, [])
const camera = new T.PerspectiveCamera(P.fovDegrees, w / h, P.near, P.far)

function sheet(names: readonly string[], columns: number, dark: boolean): { data: string; costs: { calls: number; triangles: number }[] } {
  const canvas = document.createElement('canvas')
  canvas.width = columns * w
  canvas.height = Math.ceil(names.length / columns) * h
  const ctx = canvas.getContext('2d')!
  const scene = new T.Scene()
  scene.add(camera, lookStock('breach').atmosphere())
  const owned = [] as ReturnType<typeof getAsset>[]
  const put = (asset: AssetName, x: number, z: number, clip?: string) => {
    const a = getAsset(asset, assetSpec(asset).size, 0, 'breach')
    a.root.position.set(x, 0, z)
    if (clip) a.setPose(clip, 0)
    scene.add(a.root)
    owned.push(a)
  }
  for (const x of [-24, 0, 24]) for (const z of [0, -24]) put('ground.park', x, z)
  for (const z of [0, -24]) put('ground.path', 0, z)
  if (!dark) put('prop.lamp', 3.2, -7, 'on')
  put('animal.velociraptor', -1.2, -11, 'idle')
  camera.position.set(0, 1.65, 0)
  camera.rotation.set(-0.02, 0, 0)
  const eye = new T.Group()
  camera.clear()
  camera.add(eye)
  const rig = createOwnHands(lookStock('breach'))
  const over = createHeldOverWorld()
  light.apply(rig.root, 'fp.own')
  over.over(rig.root)
  eye.add(rig.root)
  const costs = names.map((name, i) => {
    // Twice, so the left hand has come to where it is wanted.
    rig.pose({ ...REST, ...STATES[name] })
    rig.pose({ ...REST, ...STATES[name] }, 5)
    const shot = STATES[name]?.shot
    light.frame([], shot === 0 ? [{ what: 'muzzle', at: camera.position.clone(), power: 30 }] : [], camera.position, 8, owned.flatMap((a) => worldLights(a.root)), { interior: false, flash: shot === 0 ? 1 : 0 })
    print.render(scene, camera)
    ctx.drawImage(renderer.domElement, (i % columns) * w, Math.floor(i / columns) * h)
    ctx.fillStyle = '#9fb'
    ctx.font = '9px monospace'
    ctx.fillText(name, (i % columns) * w + 3, Math.floor(i / columns) * h + 9)
    return { calls: print.cost.calls, triangles: print.cost.triangles }
  })
  rig.dispose()
  for (const a of owned) a.dispose()
  return { data: canvas.toDataURL(), costs }
}

const params = new URLSearchParams(location.search)
const all = () => (params.get('only')?.split(',') ?? Object.keys(STATES)).filter((n) => n in STATES)
;(window as unknown as { ownHands: unknown }).ownHands = (names?: string[], columns = 4) => sheet(names ?? all(), columns, params.has('dark'))
if (!params.has('shoot')) {
  const img = new Image()
  img.src = sheet(all(), Number(params.get('columns') ?? 4), params.has('dark')).data
  document.body.append(img)
}
