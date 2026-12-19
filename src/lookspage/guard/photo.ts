import * as T from 'three'
import { assetSpec, type AssetName } from '../../contract/asset-names.ts'
import { getAsset } from '../../assets/registry.ts'
import { lookStock, saveFlash, saveBeats, stageSave, eyePairs, animalGaze, worldLights, type Light } from '../../assets/looks/brochure/index.ts'
import { NIGHT_PRINT as P } from '../../core/data/look.ts'
import { createNightPrint } from '../../game/scene/print.ts'
import { createHeldOverWorld } from '../../game/fp/held.ts'
import { createMarks, tagged } from '../../game/scene/marks.ts'
import { frames, type View } from './views.ts'

const renderer = new T.WebGLRenderer({ preserveDrawingBuffer: true })
const print = createNightPrint(renderer)
const marks = createMarks(print)
const eyes = eyePairs(print.viewport, print.depth)
print.over.add(eyes.object)
const stock = lookStock('breach')
const width = 1280, height = 800
print.fit(width, height)
const camera = new T.PerspectiveCamera(P.fovDegrees, width / height, P.near, P.far)
const scene = new T.Scene()
scene.add(camera, stock.atmosphere())
const lamps: Light[] = []
function put(name: AssetName, x = 0, d = 0, pose = '', variant = 0, yaw = 0, y = 0) {
  const a = getAsset(name, assetSpec(name).size, variant, 'breach')
  a.root.position.set(x, y, -d)
  a.root.rotation.y = yaw
  if (pose) a.setPose(pose, 0)
  scene.add(a.root)
  lamps.push(...worldLights(a.root))
  return a
}
put('ground.park', 0, 0, '', 0, 0, -0.02)
for (const d of [-24, 0, 24]) put('ground.path', 0, d, '', 5)
put('prop.lamp', -5.4, 3.8, 'on')
put('prop.lamp', 5.4, 8, 'on')
put('prop.lamp', -5.4, 20, 'dead')
put('gate.pen', 1, 21, 'open', 107)
for (const s of [-1, 1]) {
  for (const d of [10, 15, 23]) {
    put('plant.areca', s * (d === 15 ? 8 : 6), d, '', d % 3, d)
    put('plant.heliconia', s * 5.7, d, '', 1)
  }
  put('fence.electric', 1 + s * 8, 21, 'dead')
}
const held = new T.Group()
camera.add(held)
for (const name of ['fp.hands', 'fp.rifle'] as const) held.add(put(name, 0, 0, 'walk').root)
createHeldOverWorld().over(held)
const flash = getAsset('fx.muzzle', assetSpec('fx.muzzle').size, 0, 'breach')
scene.add(flash.root)
const stain = put('prop.fall')
const mark = new T.Vector3()
export const canvas = renderer.domElement
const guards = Array.from({ length: 6 }, (_, i) => put('person.detail', 0, 0, '', 12 + i))
const hunters = {
  'animal.velociraptor': put('animal.velociraptor'),
  'animal.dilophosaurus': put('animal.dilophosaurus'),
  'animal.apex': put('animal.apex'),
}
const actors = [...guards, ...Object.values(hunters)]

export function draw(view: View, seconds: number, distance = 0, previous = seconds - 0.0001) {
  const { member, hunter, clip, mirror } = view
  const guard = guards[member]!, animal = hunters[hunter]
  for (const a of actors) a.root.visible = a === guard || a === animal
  stageSave(guard, animal, hunter, clip, mark, 0, seconds, mirror, stain)
  const { down, again } = saveBeats[clip]
  if (clip === 'saveApex' && seconds > down + 20) animal.setPose('rise', seconds - down - 20)
  const crossed = (beat: number) => previous < beat && seconds >= beat
  const spill = saveFlash(guard, flash, crossed(0) || (again !== null && crossed(again)))
  const centre = guard.root.position.clone().lerp(animal.root.position, 0.5)
  // For long animals use the place of the bite, so the near view does
  // not stand on the victim while measuring to the attacker's hips.
  if (clip === 'saveApex') centre.set(0, 0, guard.root.position.z)
  if (hunter === 'animal.dilophosaurus') centre.x -= 0.52
  camera.position.set(0, 1.65, 0)
  camera.rotation.x = -0.205
  if (distance) {
    camera.position.set(centre.x, 1.65, centre.z + distance)
    camera.rotation.x = -Math.atan2(1.46, distance)
  }

  eyes.set(seconds <= 0 ? [animalGaze(hunter, animal.root)] : [])
  const time = 8 + seconds
  marks.set(lamps.filter(tagged), camera, time)
  stock.setLights({ lamps: [...spill, ...lamps], time, viewport: [print.viewport.x, print.viewport.y], ...P.lighting })
  print.render(scene, camera)
}

function sheet(view: View, distances: boolean) {
  const page = document.createElement('canvas')
  const times = frames(view)
  const cols = distances ? 2 : 4
  page.width = width * cols
  page.height = height * (distances ? 1 : 2)
  const ctx = page.getContext('2d')!
  ctx.imageSmoothingEnabled = false
  for (const [i, t] of (distances ? [3, 20] : times).entries()) {
    draw(view, distances ? saveBeats[view.clip].down : t, distances ? t : 0)
    ctx.drawImage(canvas, (i % cols) * width, Math.floor(i / cols) * height, width, height)
  }
  return page.toDataURL()
}
declare global {
  interface Window { guardSheet: typeof sheet }
}
window.guardSheet = sheet
