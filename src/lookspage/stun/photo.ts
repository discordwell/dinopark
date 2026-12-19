import * as T from 'three'
import { assetSpec, type AssetName } from '../../contract/asset-names.ts'
import { getAsset } from '../../assets/registry.ts'
import { lookStock, saveFlash, stageStun, hurtSpeed, hurtVariant, eyePairs, animalGaze, worldLights, type Light } from '../../assets/looks/brochure/index.ts'
import { NIGHT_PRINT as P } from '../../core/data/look.ts'
import { createNightPrint } from '../../game/scene/print.ts'
import { createHeldOverWorld } from '../../game/fp/held.ts'
import { createMarks, tagged } from '../../game/scene/marks.ts'
import { frames, again, stand, hold, handFrames, actions, type View } from './views.ts'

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
put('prop.lamp', -5.4, 5.8, 'on')
put('prop.lamp', 6.8, 6.2, 'on')
put('prop.lamp', -5.4, 20, 'dead')
put('gate.pen', 1, 24, 'open', 107)
for (const s of [-1, 1]) {
  for (const d of [10, 15, 23]) {
    put('plant.areca', s * (d === 15 ? 10 : 9), d, '', d % 3, d)
    put('plant.heliconia', s * 8.7, d, '', 1)
  }
  put('fence.electric', 1 + s * 8, 24, 'dead')
}
const held = new T.Group()
camera.add(held)
const gear = [0, hurtVariant].map(variant => {
  const hands = put('fp.hands', 0, 0, '', variant), rifle = put('fp.rifle', 0, 0, '', variant)
  held.add(hands.root, rifle.root)
  return { hands, rifle }
})
createHeldOverWorld().over(held)
const animals = {
  'animal.triceratops': put('animal.triceratops'),
  'animal.stegosaurus': put('animal.stegosaurus'),
  'animal.diplodocus': put('animal.diplodocus'),
  'animal.apex': put('animal.apex'),
}
const guards = {
  'animal.triceratops': put('person.detail', 0, 0, '', 12),
  'animal.stegosaurus': put('person.detail', 0, 0, '', 13),
  'animal.diplodocus': put('person.detail', 0, 0, '', 15),
  'animal.apex': put('person.detail', 0, 0, '', 17),
}
const flash = getAsset('fx.muzzle', assetSpec('fx.muzzle').size, 0, 'breach')
scene.add(flash.root)
const stain = put('prop.fall')
const raptor = put('animal.velociraptor', 0, 5, 'death', 0, -1.32)
raptor.setPose('death', raptor.clipLength('death'))
const actors = [...Object.values(guards), ...Object.values(animals), stain, raptor, flash]
const mark = new T.Vector3()
export const canvas = renderer.domElement
// Measure once at the same inhalation as the plate. Keep a stationary
// eye while playing the other half of the breath or the rise.
const anchors = new Map<View, T.Vector3>()

export function draw(view: View, seconds: number, distance = 0, previous = seconds - 0.0001) {
  for (const a of actors) a.root.visible = false
  const hurt = view === 'hands' && seconds >= 4
  const kit = gear[Number(hurt)]!
  for (const g of gear) g.hands.root.visible = g.rifle.root.visible = g === kit
  const clip = view !== 'hands' ? 'walk' : seconds >= 8 ? 'flinch' : actions[Math.floor(seconds) % 4]!
  const at = view !== 'hands' ? 0 : seconds >= 8 ? seconds - 8 : seconds % 1
  for (const piece of [kit.hands, kit.rifle]) piece.setPose(clip, at)
  camera.position.set(0, 1.65, 0)
  camera.rotation.set(-0.155, 0, 0)
  const spill: Light[] = []
  eyes.set([])
  if (view === 'hands') {
    if (clip === 'fire' && at < 0.115) {
      flash.root.visible = true
      flash.setPose('fire', at)
      const muzzle = kit.rifle.root.getObjectByName('muzzle')!
      muzzle.getWorldPosition(flash.root.position)
      muzzle.getWorldQuaternion(flash.root.quaternion)
      spill.push(...worldLights(flash.root))
    }
  } else if (distance < 0) {
    raptor.root.visible = true
    camera.position.z = 15
    camera.rotation.x = -0.055
  } else {
    const man = guards[view], animal = animals[view]
    man.root.visible = animal.root.visible = true
    if (distance && !anchors.has(view)) {
      stageStun(man, animal, view, mark, 0, hold)
      const head = animal.root.getObjectByName(view === 'animal.apex' ? 'skull' : 'head')!
      anchors.set(view, head.getWorldPosition(new T.Vector3()))
    }
    const walking = stageStun(man, animal, view, mark, 0, seconds, false, stain)
    if (walking) {
      const elapsed = seconds - stand
      animal.setPose('hurtWalk', elapsed)
      animal.root.translateZ(hurtSpeed[view].walk * elapsed)
    }
    const crossed = (beat: number) => previous < beat && seconds >= beat
    spill.push(...saveFlash(man, flash, crossed(0) || crossed(again)))
    if (seconds < 0) eyes.set([animalGaze(view, animal.root)])
    if (distance) {
      // Measure from the head pivot at grade. Leave the camera level in
      // azimuth. At three metres bring the head into the centre of the lens.
      camera.position.copy(anchors.get(view)!)
      camera.position.y = 1.65
      camera.position.z += distance
      camera.rotation.x = distance === 3 ? (view === 'animal.diplodocus' ? 0.025 : -0.11) : -0.055
    }
  }
  const time = 8 + (view === 'hands' ? at : seconds)
  marks.set(lamps.filter(tagged), camera, time)
  stock.setLights({ lamps: [...spill, ...lamps], time, viewport: [print.viewport.x, print.viewport.y], ...P.lighting })
  print.render(scene, camera)
}

function sheet(view: View, detail: boolean) {
  const page = document.createElement('canvas')
  const times = view === 'hands' ? handFrames : detail ? [hold, hold] : frames
  const cols = detail ? 2 : 4
  page.width = width * cols
  page.height = height * times.length / cols
  const ctx = page.getContext('2d')!
  ctx.imageSmoothingEnabled = false
  for (const [i, t] of times.entries()) {
    draw(view, t, detail ? (i ? -1 : 3) : i === 11 ? 20 : 0)
    ctx.drawImage(canvas, (i % cols) * width, Math.floor(i / cols) * height, width, height)
  }
  return page.toDataURL()
}
declare global {
  interface Window { stunSheet: typeof sheet }
}
window.stunSheet = sheet
