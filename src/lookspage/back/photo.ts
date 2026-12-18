import * as T from 'three'
import { createStage } from '../../gfx/stage.ts'
import { applyIso, createIsoCamera, stepFor, halfHeight } from '../../gfx/rigs/iso.ts'
import { createTopDownScene } from '../../game/builder/topDownScene.ts'
import { walkLife } from '../../game/builder/walkLife.ts'
import { createNightPrint } from '../../game/scene/print.ts'
import { createEntityLayer } from '../../game/render/entities.ts'
import { NIGHT_PRINT } from '../../core/data/look.ts'
import { PLAYER } from '../../core/data/breach.ts'
import { groundFields, lookStock, worldLights, type Light } from '../../assets/looks/brochure/index.ts'
import { layout, time, site } from './layout.ts'
import type { View } from './views.ts'

declare global {
  interface Window {
    backPrint: { calls: number; triangles: number }
  }
}

export function expose(view: View) {
  if (view.startsWith('night-')) return walk(view)
  const { entities, guests, meadow, h, target } = layout(view)
  const stage = createStage()
  const scene = createTopDownScene(
    {
      stage,
      overlay: document.createElement('div'),
      act() {
        throw Error('still')
      },
      setUi() {},
      hold() {},
      console() {},
    },
    site,
  )
  const step = stepFor(h)
  const r = (halfHeight(step + 1) * 1.6) / Math.SQRT2
  const opening = { min: { x: target.x - r, z: target.z + r }, max: { x: target.x + r, z: target.z - r } }
  const frame = {
    entities,
    pens: [],
    guests,
    marks: [],
    meadow,
    opening,
    arriving: entities.some((e) => e.key === 'building:visitorCenter'),
  }
  scene.frame(0, frame)
  if (h === 273) window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Minus' }))
  scene.frame(time, frame)
  const camera = createIsoCamera()
  applyIso(camera, { target, step }, 1.6)
  stage.useCamera(camera)
  stage.render()
  const { calls, triangles } = stage.renderer.info.render
  return { calls, triangles }
}

// World coordinates in exactly the park surveyed above. No light tuples
// belong to the works. The downward return follows the eye in the stock.
const eyes: Partial<Record<View, [number, number, number, number, number]>> = {
  'night-lane': [398, 252, 393, 1.1, 228],
  'night-cross': [396, 231, 395, 1.3, 237],
  'night-gate': [229, 366, 228, 2.3, 360],
  'night-open': [347, 365, 348, 1.8, 358],
  'night-yard': [219, 372, 212, 1.07, 372],
  'night-dock': [211, 372, 204, 1.85, 372],
}

function walk(view: View) {
  const [x, z, tx, ty, tz] = eyes[view]!
  const { entities, meadow } = layout(view)
  const renderer = new T.WebGLRenderer({ preserveDrawingBuffer: true })
  const print = createNightPrint(renderer)
  print.fit(1440, 900)
  document.body.append(renderer.domElement)
  const { fovDegrees, near, far } = NIGHT_PRINT
  const eye = new T.PerspectiveCamera(fovDegrees, 1.6, near, far)
  eye.position.set(x, PLAYER.eyeHeight, z)
  eye.lookAt(tx, ty, tz)
  const stock = lookStock('breach')
  stock.setGround(groundFields(30, 20, entities))
  const scene = new T.Scene(),
    group = new T.Group()
  scene.add(group, eye, stock.atmosphere())
  const pieces = [...entities, ...walkLife(site, meadow).night].filter(
    (e) =>
      e.asset === 'ground.park' || e.asset === 'ground.exhibit' || Math.hypot(e.at.x - x, e.at.z - z) < 53,
  )
  createEntityLayer(group, { look: 'breach' }).sync(pieces)
  const dist = ([a, , b]: Light) => (a - x) ** 2 + (b - z) ** 2
  const lamps = group.children
    .flatMap((o) => worldLights(o))
    .sort((a, b) => dist(a) - dist(b))
    .slice(0, 16)
  stock.setLights({ lamps, time, viewport: [288, 180], print: true, interior: false })
  print.render(scene, eye)
  return print.cost
}
