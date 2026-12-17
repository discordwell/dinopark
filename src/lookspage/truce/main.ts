import * as T from 'three'
import { assetSpec, type AssetName } from '../../contract/asset-names.ts'
import { getAsset } from '../../assets/registry.ts'
import { batchPack, lookStock } from '../../assets/looks/brochure/index.ts'
import { PLAYER } from '../../core/data/breach.ts'
import { NIGHT_PRINT } from '../../core/data/look.ts'
import { createNightPrint } from '../../game/scene/print.ts'
import { ranges, type View } from './views.ts'

const params = new URLSearchParams(location.search)
const view = (params.get('view') ?? 'compy') as View
const range = Number(params.get('m') ?? ranges[view][1])
const stamp = view === 'stamp'
let clip = params.get('clip') ?? (stamp ? 'attack' : 'warn')
let time = Number(params.get('t') ?? (stamp ? 0.32 : 1.14))
const renderer = new T.WebGLRenderer({ preserveDrawingBuffer: true })
document.body.append(renderer.domElement)
const print = createNightPrint(renderer)
print.fit(960, 540)
const { fovDegrees, near, far, lighting } = NIGHT_PRINT
const camera = new T.PerspectiveCamera(fovDegrees, 16 / 9, near, far)
camera.position.set(0, PLAYER.eyeHeight, range)
const scene = new T.Scene()
const shop = lookStock('breach')
shop.setLights({ ...lighting, lamps: [], time: 1.14, viewport: [320, 180] })
scene.add(shop.atmosphere())
const make = (name: AssetName) => getAsset(name, assetSpec(name).size, 0, 'breach')
scene.add(make('ground.park').root)
const path = make('ground.path')
path.root.scale.set(0.34, 1, 3)
scene.add(path.root)
for (const side of [-1, 1]) {
  const post = make('prop.lamp')
  post.setPose('dead', 0)
  post.root.position.set(side * 7, 0, -3)
  const rail = make('fence.light')
  rail.root.position.set(side * 7, 0, 2)
  rail.root.rotation.y = Math.PI / 2
  const palm = make('plant.areca')
  palm.root.position.set(side * 7, 0, -6)
  scene.add(rail.root, palm.root, post.root)
}

// Keep every pivot at the requested radius. The gaps are uneven so an
// overlapped feed cannot manufacture the appearance of a larger pack.
const offsets = view === 'compy' ? [-2.05, -0.61, 0.57, 2.24] : view === 'gallimimus' ? [-5, 0.2, 5.4] : [0]
const actors = offsets.map(x => {
  const animal = make(stamp ? 'animal.diplodocus' : `animal.${view}`)
  animal.root.position.set(x, 0, range - Math.sqrt(range * range - x * x))
  return animal
})
const pack = actors.length > 1 ? batchPack(actors) : null
scene.add(pack?.root ?? actors[0]!.root)
if ((stamp && range > 6) || view === 'diplodocus') camera.lookAt(0, 4.35, 0)

function expose() {
  actors.forEach((actor, i) => {
    const p = actor.root.position
    const bearing = Math.atan2(-p.x, range - p.z)
    actor.root.rotation.y = bearing + (stamp ? (range > 6 ? 1.25 : 0.28) : clip === 'eat' ? Math.PI / 2 : 0)
    // On the old rig use the moving warning the view selected in stalk.
    const pose = clip === 'warn' && !actor.clips.includes('warn') ? 'walk' : clip
    actor.setPose(pose, time + (pose === 'eat' || pose === 'idle' ? i * 0.19 : 0))
  })
  pack?.update()
  print.render(scene, camera)
  document.title = `${view} · ${range} m · ${clip} · ${time.toFixed(3)} s`
}
window.addEventListener('keydown', event => {
  if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
    time = Math.max(0, time + (event.key === 'ArrowRight' ? 1 : -1) / 30)
  } else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
    const clips = ['eat', 'idle', 'warn', 'walk']
    clip = clips[(clips.indexOf(clip) + (event.key === 'ArrowUp' ? 1 : 3)) % clips.length]!
  } else return
  expose()
})
expose()
window.__viewerReady = true
