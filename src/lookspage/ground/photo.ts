import * as T from 'three'
import { lookStock, worldLights } from '../../assets/looks/brochure/index.ts'
import type { OperationsAct } from '../../contract/game.ts'
import { PLAN_LOOK } from '../../core/data/planLook.ts'
import { startSeedAct } from '../../core/acts/seed.ts'
import { cellAt, seedOf } from '../../core/ids.ts'
import { consoleView } from '../../core/view/consoleView.ts'
import { meadowOf } from '../../core/view/builderView.ts'
import { createTopDownScene } from '../../game/builder/topDownScene.ts'
import { createEntityLayer } from '../../game/render/entities.ts'
import { placeGround } from './placement.ts'
import { assetSpec } from '../../contract/asset-names.ts'
import { getAsset } from '../../assets/registry.ts'
import { parkPicture } from '../../game/builder/parkPicture.ts'
import { createMapFace } from '../../game/fp/mapFace.ts'
import { MAP_FACE } from '../../core/data/look.ts'
import { wayIn } from '../../game/builder/wayIn.ts'
import { arrivalPieces } from '../../assets/looks/brochure/arrival.ts'
import { createStage } from '../../gfx/stage.ts'
import { halfHeight } from '../../gfx/rigs/iso.ts'
import { morning, miniature, reserve, secondDay, type Park } from '../land/parks.ts'
import type { View } from './views.ts'

declare global {
  interface Window {
    groundPark?: OperationsAct
    groundCount?: { triangles: number; calls: number }
  }
}

function park(view: View): Park {
  if (view.startsWith('small')) {
    const p = miniature()
    const entities = p.frame.entities.filter((e) => !e.key.startsWith('surround:'))
    // The catalogue loop has no rules state. Reserve its three enclosures,
    // walks and two-cell hall in the game's 30-column cell numbering.
    const clear = []
    for (let i = 0; i < 12; i++)
      for (let j = 0; j < 8; j++) {
        const open = entities.every((e) => {
          const r =
            e.asset === 'ground.pen'
              ? e.length! / 2
              : e.asset === 'building.visitor-center'
                ? 24
                : e.asset === 'ground.path'
                  ? 12
                  : 0
          return !r || Math.max(Math.abs(e.at.x - 24 * i - 12), Math.abs(e.at.z - 24 * j - 12)) >= r + 12
        })
        if (open) clear.push(cellAt(i, j)!)
      }
    return { ...p, frame: { ...p.frame, entities, meadow: { clear, seed: p.seed, walks: [], keepFree: [] } } }
  }
  if (view === 'seed-first') {
    const p = morning()
    return { ...p, frame: { ...p.frame, meadow: meadowOf(startSeedAct(seedOf(1)).park) } }
  }
  const day = window.groundPark ?? secondDay()
  const p = reserve(day)
  const { meadow } = consoleView(day, [])
  if (view === 'point') {
    // Seed 1 has two inland ridges. Move the eastern one out to the water
    // for this separate joining study and keep its flanks free of scatter.
    const entities = p.frame.entities
      .filter((e) => !e.key.startsWith('meadow:'))
      .map((e) => (e.asset === 'ground.ridge' && e.at.z === 204 ? { ...e, at: { ...e.at, x: e.at.x + 72 } } : e))
    return { ...p, frame: { ...p.frame, entities } }
  }
  return { ...p, frame: { ...p.frame, meadow } }
}

function day(p: Park, view: View) {
  const stage = createStage()
  const plan = createTopDownScene(
    {
      stage,
      overlay: document.createElement('div'),
      act() {
        throw Error('Still')
      },
      setUi() {},
      hold() {},
      console() {},
    },
    p.site,
  )
  const { width, height } = p.site
  // Invert fitIso at 16:10. Use the live game's first-frame framing for the entrance.
  const detail = view === 'cutting'
  const h = halfHeight(detail ? 3 : view === 'point' ? 4 : view.endsWith('wide') ? 8 : 6)
  const { top, bottom } = PLAN_LOOK.openingRoom
  const side = Math.SQRT2 * h * (1 - top - bottom)
  const offset = Math.SQRT2 * h * (bottom - top)
  const aim =
    view === 'cutting'
      ? { x: 252, z: 396 }
      : view === 'point'
        ? { x: 720, z: 204 }
        : { x: width * 12, z: height * 12 + (width === 30 && !view.endsWith('wide') ? 60 : 0) }
  const corner = (s: number) => ({ x: aim.x - offset + s * side, z: aim.z - offset + s * side })
  plan.frame(1.14, { ...p.frame, opening: { min: corner(-1), max: corner(1) }, wayIn: view.endsWith('first') })
  placeGround(stage.scene, p)
  stage.render()
  return stage.renderer
}

function night(p: Park, view: View) {
  const renderer = new T.WebGLRenderer({ preserveDrawingBuffer: true })
  renderer.setSize(288, 180, false)
  document.body.append(renderer.domElement)
  const scene = new T.Scene()
  const shop = lookStock('breach')
  scene.add(shop.atmosphere())
  const camera = new T.PerspectiveCamera(52, 1.6, 0.09, 34)
  const hall = p.frame.entities.find((e) => e.key === 'building:visitorCenter')!
  const x = hall.at.x,
    z = p.site.height * 24
  const root = new T.Group()
  scene.add(root)
  const row = wayIn(p.site, hall).filter(
    (e) => e.key.startsWith('verge:') && e.at.z >= z - 12 && Math.abs(e.at.x - x) < 48,
  )
  createEntityLayer(root, { look: 'breach' }).sync([
    ...p.frame.entities.filter((e) => e.asset === 'ground.park' || e === hall),
    ...row,
    ...arrivalPieces(x, z, 'breach', 1),
  ])
  if (view.startsWith('small')) {
    camera.position.set(x + 9, 1.65, z + 15)
    camera.lookAt(x - 5, 2.3, z + 26)
  } else {
    camera.position.set(x + 2, 1.65, z - 6)
    camera.lookAt(x - 2, 2.6, z + 5)
  }
  shop.setLights({ time: 1.14, viewport: [288, 180], lamps: worldLights(root) })
  if (view.includes('paper')) {
    // The paper runs its own builder render inside the night frame.
    // Apply the same placement to that single exposure.
    const render = renderer.render.bind(renderer)
    renderer.render = (world, lens) => {
      if (world instanceof T.Scene && lens instanceof T.OrthographicCamera) placeGround(world, p)
      render(world, lens)
    }
    const [width, height] = MAP_FACE.picture
    const pic = parkPicture(
      renderer,
      { site: p.site, entities: p.frame.entities, meadow: p.frame.meadow },
      { width, height },
      { northUp: MAP_FACE.northUp },
    )
    renderer.render = render
    const map = getAsset('fp.map', assetSpec('fp.map').size, 0, 'breach')
    map.setPose('idle', 1.14)
    map.root.position.y = MAP_FACE.lift
    camera.add(map.root)
    scene.add(camera)
    const face = createMapFace(() => pic, 24)
    face.attach(map.root)
    const direction = camera.getWorldDirection(new T.Vector3())
    // Use the same full-survey crop for both print comparisons.
    face.draw({
      ground: [],
      pens: [],
      markers: [{ kind: 'player', label: '', x: camera.position.x / 24, y: camera.position.z / 24 }],
      facing: Math.atan2(-direction.x, -direction.z),
      raisedSeconds: 1.14,
      circle: null,
      notes: [],
      route: [],
      wake: null, supplied: [],
    })
  }
  renderer.render(scene, camera)
  return renderer
}

export function expose(view: View) {
  const p = park(view)
  const renderer = view.endsWith('night') ? night(p, view) : day(p, view)
  const { triangles, calls } = renderer.info.render
  window.groundCount = { triangles, calls }
  window.__viewerReady = true
}
