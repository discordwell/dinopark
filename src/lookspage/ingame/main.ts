import * as T from 'three'
import type { BreachAct } from '../../contract/game.ts'
import { HUNTER_SIGHT } from '../../core/data/animals.ts'
import { breachScenery, breachView } from '../../core/view/firstPersonView.ts'
import { mountFirstPerson } from '../../game/fp/fpScreen.ts'
import { createStage } from '../../gfx/stage.ts'
import { getAsset } from '../../assets/registry.ts'
import { lookStock, shadowPass, vergeTiles } from '../../assets/looks/brochure/index.ts'
import { assetSpec, type AssetName } from '../../contract/asset-names.ts'
import { startSeedAct } from '../../core/acts/seed.ts'
import { cellX, seedOf } from '../../core/ids.ts'
import { parkEntities } from '../../core/view/builderView.ts'
import { PLAYER } from '../../core/data/breach.ts'
import { NIGHT_PRINT } from '../../core/data/look.ts'
import { PLAN_LOOK } from '../../core/data/planLook.ts'
import { SITE, CELL_WORLD_METRES as M } from '../../core/data/scale.ts'
import { createEntityLayer } from '../../game/render/entities.ts'
import { createNightPrint } from '../../game/scene/print.ts'
import { applyIso, createIsoCamera } from '../../gfx/rigs/iso.ts'

const params = new URLSearchParams(location.search)
const view = params.get('view') ?? 'scale'
const day = ['scale', 'site', 'arrival', 'works'].includes(view)
const look = day ? 'builder' : 'breach'
const shop = lookStock(look)
const scene = new T.Scene()


function place(name: AssetName, x: number, z: number, yaw = 0, variant = 0) {
  const asset = getAsset(name, assetSpec(name).size, variant, look)
  asset.root.position.set(x, 0, z)
  asset.root.rotation.y = yaw
  scene.add(asset.root)
  return asset
}

function plan(renderer: T.WebGLRenderer) {
  const camera = createIsoCamera()
  let target = { x: 0, z: 0 }, step = 0
  renderer.setSize(960, 540)
  shop.setLights({ sun: [...PLAN_LOOK.kitSun] })
  if (view === 'scale') {
    place('ground.park', 0, 0)
    place('plant.sea-almond', -9, 7)
    place('plant.areca', -11, 0, 1.3)
    place('plant.heliconia', 7, -14)
    place('animal.triceratops', -3, 4, 2.16).setPose('idle', 0.3)
    place('animal.apex', 4, -6, -1.06).setPose('idle', 0.3)
    place('fence.wire', 5, 6, Math.PI / 4)
    place('person.guest', 3, 9, 2.35).setPose('walk', 0.35)
    place('person.guest', 4, 8.6, -0.8, 3).setPose('walk', 0.6)
  } else if (view === 'works') {
    place('ground.park', 0, 0)
    place('ground.service-road', -22, 0, Math.PI / 2).root.scale.x = 0.25
    place('building.strongpoint', 0, 0).setPose('closed', 0)
    step = 2
  } else {
    const state = startSeedAct(seedOf(1))
    const entities = parkEntities(state.park, state.risk)
    const w = SITE.width * M, d = SITE.height * M
    scene.background = new T.Color('#58965c')
    for (const { i, j, yaw, variant } of vergeTiles(SITE.width, SITE.height, cellX(state.park.visitorCenter!)))
      place('ground.verge', (i + 0.5) * M, (j + 0.5) * M, yaw, variant)
    target = { x: w / 2, z: d / 2 }
    // Fill the last few metres between the scaled apron and the hedge.
    const hall = entities.find(e => e.asset === 'building.visitor-center')!
    const gap = M - 15 * hall.scale
    const join = place('ground.path', hall.at.x, d - gap / 2)
    join.root.scale.set(22 / M, 1, gap / M)
    join.root.position.y = 0.025
    step = PLAN_LOOK.zoomSteps.length - 1
    if (view === 'arrival') {
      target = { x: hall.at.x + M, z: hall.at.z }
      step = 3
    }
    const layer = createEntityLayer(scene, { shareStill: true })
    layer.sync(entities.map(e => e.asset.startsWith('plant.') ? { ...e, scale: 1 } : e))
  }
  applyIso(camera, { target, step }, 16 / 9)
  scene.add(shadowPass(scene.children).mesh)
  renderer.render(scene, camera)
}

function hunt(renderer: T.WebGLRenderer) {
  const species = (['velociraptor', 'dilophosaurus', 'apex'] as const).find(s => s === view)
  if (!species) throw Error('Unknown view')
  const range = Number(params.get('m') ?? 18)
  const eating = params.get('clip') === 'eat'
  const t = Number(params.get('t') ?? 1.14)
  const { fovDegrees, near, far, lighting } = NIGHT_PRINT
  const camera = new T.PerspectiveCamera(fovDegrees, 16 / 9, near, far)
  camera.position.set(0, PLAYER.eyeHeight, range)
  const print = createNightPrint(renderer)
  print.fit(960, 540)
  shop.setLights({ ...lighting, lamps: [], time: t, viewport: [320, 180] })
  scene.add(shop.atmosphere())
  place('ground.park', 0, 0)
  place('ground.path', 0, 0).root.scale.set(0.34, 1, 3)
  for (const x of [-7, 7]) {
    place('prop.lamp', x, -3).setPose('dead', 0)
    place('plant.areca', x, -6)
    place('fence.light', x, 2, Math.PI / 2)
  }
  const a = place(`animal.${species}`, 0, 0, eating ? Math.PI / 2 : 0)
  const clip = eating ? 'eat' : 'warn'
  a.setPose(clip, t)
  print.render(scene, camera)
}

// Replay the two saves through the game's own screen. Change only the
// selection of clip and heading, leaving all game state and lights alone.
async function pack() {
  const shot = params.get('beat') === 'ignore' ? 'ignore' : 'watch'
  const act: BreachAct = await (await fetch(shot + '.json')).json()
  const stage = createStage()
  const overlay = document.createElement('div')
  document.body.append(overlay)
  const screen = mountFirstPerson({
    stage, overlay, act() { throw Error('Still') }, hold() {}, console() {}, setUi() {},
  }, breachScenery(act.level, act.park, act.risk))
  const frame = breachView(act, [])
  const entities = frame.entities.map(e => {
    if (e.asset !== 'animal.dilophosaurus') return e
    const a = act.breach.actors.find(a => e.key === 'actor:' + a.id)
    if (!a) return e
    const att = act.breach.attention[a.id]
    const p = act.breach.player.at
    const facing = Math.atan2(p.x - e.at.x, p.z - e.at.z)
    if (att?.state === 'warning') return { ...e, facing, clip: 'warn' as const, clipTime: att.noticed - HUNTER_SIGHT.warnSeconds }
    return e.clip === 'eat' ? { ...e, facing: facing + Math.PI / 2 } : e
  })
  screen.draw({ ...frame, entities }, 0)
  stage.render()
}

async function shoot() {
  if (view === 'pack') await pack()
  else {
    const renderer = new T.WebGLRenderer({ antialias: day, stencil: day })
    document.body.append(renderer.domElement)
    if (day) plan(renderer)
    else hunt(renderer)
  }
  window.__viewerReady = true
}
void shoot()
