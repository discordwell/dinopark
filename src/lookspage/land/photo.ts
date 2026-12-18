import * as T from 'three'
import { lookStock, worldLights, type Light } from '../../assets/looks/brochure/index.ts'
import { getAsset } from '../../assets/registry.ts'
import { assetSpec, type AssetName } from '../../contract/asset-names.ts'
import type { OperationsAct } from '../../contract/game.ts'
import { PLAN_LOOK } from '../../core/data/planLook.ts'
import { createTopDownScene } from '../../game/builder/topDownScene.ts'
import { createEntityLayer } from '../../game/render/entities.ts'
import { createStage } from '../../gfx/stage.ts'
import { halfHeight } from '../../gfx/rigs/iso.ts'
import { land } from './placement.ts'
import { morning, miniature, reserve, secondDay } from './parks.ts'
import type { View } from './views.ts'

const params = new URLSearchParams(location.search)
const control = params.has('control')
const time = Number(params.get('t') ?? 1.14)
declare global {
  interface Window {
    landPark?: OperationsAct
    landCount?: { triangles: number; calls: number }
  }
}
function day(view: View) {
  const small = view.startsWith('small')
  const p = small ? miniature() : view === 'seed-first' ? morning() : reserve(window.landPark ?? secondDay())
  const { width, height } = p.site
  const hall = p.frame.entities.find((e) => e.key === 'building:visitorCenter')!
  const gate = hall.at.x / 24 - 1
  const stage = createStage()
  const host = {
    stage,
    overlay: document.createElement('div'),
    act() {
      throw Error('Still')
    },
    setUi() {},
    hold() {},
    console() {},
  }
  const plan = createTopDownScene(host, p.site)
  const { entities, flowers } = control ? { entities: p.frame.entities, flowers: [] } : land(p, gate)
  if (!control) {
    stage.scene.traverse((o) => {
      if (o instanceof T.Mesh && o.geometry instanceof T.PlaneGeometry && o.position.y === -0.3) o.visible = false
    })
    const group = new T.Group()
    stage.scene.add(group)
    createEntityLayer(group, { shareStill: true, instanced: new Set(['plant.meadow']), patchMetres: 100000 }).sync(
      flowers,
    )
  }
  // Inverse of fitIso with the plan's normal headroom. First is the game's own camera.
  const first = view.endsWith('first')
  const bend = view === 'river-bend'
  const h = halfHeight(bend ? 3 : view.endsWith('wide') ? 8 : 7)
  const { top, bottom } = PLAN_LOOK.openingRoom
  const side = h * (1 - top - bottom) * 1.36
  const offset = Math.SQRT2 * h * (bottom - top)
  const aim = bend
    ? p.frame.entities.find((e) => e.asset === 'ground.water' && e.at.x > 196)!.at
    : { x: width * 12, z: height * 12 }
  const corner = (s: number) => ({ x: aim.x - offset + s * side, z: aim.z - offset + s * side })
  plan.frame(1.14, { ...p.frame, entities, opening: { min: corner(-1), max: corner(1) }, wayIn: first })
  lookStock('builder').setLights({ time })
  stage.render()
  return stage.renderer
}

// Eye-height field studies. Same survey, lamps, print and camera in each pair.
function night(view: View) {
  const renderer = new T.WebGLRenderer({ preserveDrawingBuffer: true })
  renderer.setSize(288, 180, false)
  document.body.append(renderer.domElement)
  const scene = new T.Scene()
  const shop = lookStock('breach')
  scene.add(shop.atmosphere())
  const camera = new T.PerspectiveCamera(52, 1.6, 0.09, 34)
  const lamps: Light[] = []
  function put(name: AssetName, x: number, z: number, v = 0, clip = '') {
    const a = getAsset(name, assetSpec(name).size, v, 'breach')
    if (clip) a.setPose(clip, 1.14)
    a.root.position.set(x, 0, z)
    scene.add(a.root)
    lamps.push(...worldLights(a.root))
    return a.root
  }
  put('ground.park', 0, 0)
  if (view === 'river') {
    put('ground.water', 0, 0, 3)
    put('ground.water', 0, -24, 5)
    put('ground.water', 24, 0, 10)
    put('prop.lamp', -10, -10, 0, 'on')
    put('prop.lamp', 16, -12, 0, 'on')
    put('plant.areca', -12, -10)
    put('prop.lamp', -5, 6.7, 0, 'on')
    camera.position.set(-1, 1.65, 9.3)
    camera.lookAt(1, -0.85, 0)
  } else if (view === 'moat') {
    for (let i = -3; i <= 3; i++) {
      put('ground.moat', 8 * i, 0)
      put('fence.heavy', 8 * i, 0, 0, 'dead')
    }
    put('prop.lamp', 6, -6, 0, 'on')
    camera.position.set(-3, 1.65, -5)
    camera.lookAt(2, 0.4, -2.3)
  } else {
    put('plant.sea-almond', -3, 1)
    put('plant.areca', 1, -4)
    put('prop.lamp', 3, 1, 0, 'on')
    if (!control) put('plant.meadow', 0, 4, 0)
    camera.position.set(0, 1.65, 8)
    camera.lookAt(0, 0.56, 3)
  }
  shop.setLights({ time, viewport: [288, 180], lamps })
  renderer.render(scene, camera)
  return renderer
}

export function expose(view: View) {
  const renderer = view.includes('-') ? day(view) : night(view)
  const { triangles, calls } = renderer.info.render
  window.landCount = { triangles, calls }
  window.__viewerReady = true
}
