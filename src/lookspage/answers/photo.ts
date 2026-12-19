import * as T from 'three'
import { assetSpec, type AssetName } from '../../contract/asset-names.ts'
import { getAsset } from '../../assets/registry.ts'
import { lookStock, worldLights } from '../../assets/looks/brochure/index.ts'
import { NIGHT_PRINT as P } from '../../core/data/look.ts'
import { farShapes } from '../../game/fp/actors.ts'
import { createNightPrint } from '../../game/scene/print.ts'
import { studies, fractions, type Model } from './views.ts'
import { sampleCoats, sampleLetters } from './samples.ts'

const renderer = new T.WebGLRenderer({ preserveDrawingBuffer: true, stencil: true })
const print = createNightPrint(renderer)
const shapes = farShapes()
const stock = lookStock('breach')
const camera = new T.PerspectiveCamera(P.fovDegrees, 16 / 9, P.near, P.far)
const scene = new T.Scene()
scene.add(stock.atmosphere())
function put(name: AssetName, x = 0, y = 0, z = 0, variant = 0) {
  const a = getAsset(name, assetSpec(name).size, variant, 'breach')
  a.root.position.set(x, y, z)
  scene.add(a.root)
  return a
}
const backlight = put('prop.lamp', 0, 0, -4.8)
backlight.setPose('on', 0)
put('ground.park', 0, -.02)
for (const z of [0, 24]) put('ground.path', 0, 0, z, 5)
for (const s of [-1, 1]) {
  put('plant.areca', 10 * s, 0, -4)
  put('plant.heliconia', 8 * s, 0, -1)
}
const lamps = [-1, 1].map(s => {
  const lamp = put('prop.lamp', 5.8 * s, 0, 3.4)
  lamp.setPose('on', 0)
  return lamp.root
})
export const canvas = renderer.domElement
let current: ReturnType<typeof put> | undefined
let last = -1
export function stage(index: number, metres: number, fullSpan = false) {
  const { beast, rear, clip } = studies[index]!
  const long = beast === 'diplodocus'
  if (!current || index !== last) {
    if (current) {
      scene.remove(current.root)
      current.dispose()
    }
    current = put(`animal.${beast}`)
    last = index
  }
  const animal = current
  const closeProfile = long && metres === 10 && !rear
  const width = closeProfile && fullSpan ? 512 : 320
  print.fit(width, P.rows)
  camera.aspect = width / P.rows
  camera.updateProjectionMatrix()
  camera.position.set(0, 1.65, metres)
  const aim = long ? clip === 'flinch' ? 4.14 : 2.8 : beast === 'apex' ? 3 : beast === 'velociraptor' ? .8 : 1.8
  // A 24 m animal spans more than a 16:9 frame here. Keep the head
  // and the feet together, with a second print for the whole tail.
  if (closeProfile && !fullSpan && clip === 'flinch') camera.lookAt(2.2, 3.8, 0)
  else camera.lookAt(closeProfile && !fullSpan ? 3.4 : 0, aim, 0)
  // The last 10 m of a long tail would pass through a camera directly
  // behind the hip. Keep a little of the flank in that view.
  animal.root.rotation.y = rear ? Math.PI + (long ? .39 : .17) : clip === 'watch' ? .85 : long && clip === 'flinch' ? 1.66 : Math.PI / 2
  shapes.place({ key: beast, asset: `animal.${beast}`, at: animal.root.position,
    facing: animal.root.rotation.y, scale: 1, clip, clipTime: 0, length: null, tint: 'none' },
    animal, camera.position, true)
  for (const lamp of lamps) {
    const wide = long && !rear
    lamp.position.x = Math.sign(lamp.position.x) * (wide ? 9 : beast === 'apex' ? 6.5 : 4.6)
    lamp.position.z = wide ? 4.2 : 3.8
  }
  backlight.root.visible = long && !rear
  const lights = [...lamps, ...(backlight.root.visible ? [backlight.root] : [])].flatMap(l => worldLights(l))
  const duration = animal.clipLength(clip)
  function draw(t: number) {
    animal.setPose(clip, t)
    stock.setLights({ lamps: lights, time: 8,
      viewport: [width, P.rows], ...P.lighting })
    print.render(scene, camera)
  }
  return { duration, draw, width }
}

function strip(index: number, metres: number, fullSpan = false) {
  const { duration, draw, width } = stage(index, metres, fullSpan)
  const page = document.createElement('canvas')
  page.width = width * 8
  page.height = P.rows
  const ctx = page.getContext('2d')!
  for (const [i, at] of fractions[studies[index]!.clip].entries()) {
    draw(at * duration)
    ctx.drawImage(canvas, i * width, 0)
  }
  return page.toDataURL()
}

if (location.search.includes('shoot')) {
  window.answersStrip = strip
  window.answersCoats = beast => sampleCoats(renderer, print, beast)
  window.answersLetters = sampleLetters
}

declare global {
  interface Window {
    answersStrip: typeof strip
    answersCoats: (beast: Model) => string
    answersLetters: typeof sampleLetters
  }
}
