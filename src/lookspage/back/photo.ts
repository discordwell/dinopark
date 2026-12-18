import * as T from 'three'
import { createStage } from '../../gfx/stage.ts'
import { applyIso, createIsoCamera, stepFor, halfHeight } from '../../gfx/rigs/iso.ts'
import { createTopDownScene } from '../../game/builder/topDownScene.ts'
import { walkLife } from '../../game/builder/walkLife.ts'
import { createCrowd, type Walker } from '../../game/builder/crowd.ts'
import { createNightPrint } from '../../game/scene/print.ts'
import { createEntityLayer } from '../../game/render/entities.ts'
import { NIGHT_PRINT } from '../../core/data/look.ts'
import { PLAYER } from '../../core/data/breach.ts'
import {
  batchPack,
  shadowPass,
  guestOutfits,
  groundFields,
  lookStock,
  worldLights,
  type Light,
} from '../../assets/looks/brochure/index.ts'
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
    entities: entities.filter((e) => e.asset !== 'fence.service' && e.asset !== 'person.keeper'),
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
  // The new rails take the same 240 m patches as pen fences. Keep a
  // separate crowd under the canopy so hats never grow through its roof.
  const additions = new T.Group()
  stage.scene.add(additions)
  const rails = entities.filter((e) => e.asset === 'fence.service')
  createEntityLayer(additions, {
    shareStill: true,
    instanced: new Set(['fence.service']),
    patchMetres: 240,
  }).sync(rails)
  createEntityLayer(additions, { packs: { 'person.keeper': batchPack } }).sync(
    entities.filter((e) => e.asset === 'person.keeper'),
  )
  const stopped: Walker[] = []
  for (const e of entities)
    if (e.asset === 'platform.viewing') {
      for (const along of [-4.9, -2.31, 2.28]) {
        const x = along * e.scale,
          z = 1.27 * e.scale
        stopped.push({
          variant: stopped.length % guestOutfits,
          facing: e.facing,
          x: e.at.x + x * Math.cos(e.facing) + z * Math.sin(e.facing),
          z: e.at.z + z * Math.cos(e.facing) - x * Math.sin(e.facing),
          y: e.at.y + 2.83 * e.scale,
          clip: along < 0 ? 'idle' : 'wave',
        })
      }
    }
  createCrowd(additions, 'person.guest', guestOutfits, stopped.length).draw(stopped, time, 1.46)
  if (additions.children.length) stage.scene.add(shadowPass([additions]).mesh)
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
  'night-armoury': [374, 237, 372, 2.32, 228],
  'night-locked': [371, 235, 372, 2.12, 228],
  'night-lane': [393, 257, 395, 0.3, 235],
  'night-cross': [397, 228, 398, 1.05, 234],
  'night-gate': [229, 366, 228, 2.3, 360],
  'night-open': [344.9, 366.2, 348, 1.66, 359],
  'night-yard': [220, 371.65, 212, 1.25, 372.6],
  'night-dock': [211, 371.4, 205, 1.19, 371.3],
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
  createEntityLayer(group, { look: 'breach', shareStill: true }).sync(pieces)
  const dist = ([a, , b]: Light) => (a - x) ** 2 + (b - z) ** 2
  const lamps = group.children
    .flatMap((o) => worldLights(o))
    .sort((a, b) => dist(a) - dist(b))
    .slice(0, 16)
  stock.setLights({ lamps, time, viewport: [288, 180], print: true, interior: false })
  print.render(scene, eye)
  return print.cost
}
