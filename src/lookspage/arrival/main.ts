import { arrivalPieces, arrivals, batchCopies, shadowPass, siteGateZ, vergeTiles } from '../../assets/looks/brochure/index.ts'
import { getAsset } from '../../assets/registry.ts'
import { assetSpec } from '../../contract/asset-names.ts'
import type { BreachAct, BuildAct } from '../../contract/game.ts'
import { startSeedAct } from '../../core/acts/seed.ts'
import { PLAYER } from '../../core/data/breach.ts'
import { PLAN_LOOK } from '../../core/data/planLook.ts'
import { CELL_WORLD_METRES as M, SITE } from '../../core/data/scale.ts'
import { cellX, seedOf } from '../../core/ids.ts'
import { builderView } from '../../core/view/builderView.ts'
import { breachScenery, breachView } from '../../core/view/firstPersonView.ts'
import { IDLE_UI } from '../../core/view/screen.ts'
import { mountBuilder } from '../../game/builder/builderScreen.ts'
import { mountFirstPerson } from '../../game/fp/fpScreen.ts'
import type { ScreenHost } from '../../game/screens.ts'
import { fitIso, halfHeight } from '../../gfx/rigs/iso.ts'
import { createStage } from '../../gfx/stage.ts'
import { isNight, type NightView, views } from './views.ts'

const params = new URLSearchParams(location.search)
const view = views.find(v => v === params.get('view')) ?? 'first'
const seconds = Number(params.get('t') ?? 0)
const seed = seedOf(1)
const z = SITE.height * M
const stage = createStage()
const overlay = document.createElement('div')
overlay.className = 'overlay'
document.body.append(overlay)
const host: ScreenHost = { stage, overlay, act() { throw Error('Still') }, setUi() {}, hold() {}, console() {} }

// A direct visit needs no saved file. The photographer can supply the same
// two states from one scripted run to avoid replaying the IPO on each page.
async function park() {
  const supplied = (window as Window & { arrivalPark?: { built: BuildAct, door: BreachAct } }).arrivalPark
  if (supplied) return supplied
  const { playShape } = await import('../../../tools/shapes/play.ts')
  const { LINEAR_SHAPE } = await import('../../../tools/shapes/plans.ts')
  const { built, beats } = playShape(LINEAR_SHAPE, seed)
  return { built, door: beats.door }
}

function landing(x: number) {
  const copies = arrivals(x, z, seconds).map(p => {
    const asset = getAsset('person.guest', assetSpec('person.guest').size, p.variant, 'builder')
    asset.root.position.set(p.x, p.y, p.z)
    asset.root.rotation.y = p.facing
    asset.setPose('walk', p.clipTime)
    return { key: 'person.guest', asset }
  })
  const people = batchCopies(copies)
  stage.scene.add(people.root, shadowPass([people.root]).mesh)
}

// Invert fitIso for a requested step and target, so the live screen keeps its
// pointer, label placement, visitor scale and normal camera clamp.
function frame(x: number, depth: number, step: number) {
  const h = halfHeight(step)
  const { top, bottom } = PLAN_LOOK.openingRoom
  const shift = Math.SQRT2 * h * (bottom - top)
  const side = (1 - top - bottom) * h * 1.36
  return {
    min: { x: x - shift - side, z: depth - shift - side },
    max: { x: x - shift + side, z: depth - shift + side },
  }
}

async function plan() {
  const far = view.startsWith('far')
  const state = far ? (await park()).built : startSeedAct(seed)
  const original = builderView(state, IDLE_UI.cursor, [])
  const hall = original.entities.find(e => e.asset === 'building.visitor-center')!
  const x = hall.at.x
  const step = view === 'first' ? 3 : 1
  const opening = far ? frame(SITE.width * M / 2, z / 2, PLAN_LOOK.zoomSteps.length - 1)
    : view.startsWith('default') ? original.opening
    : frame(x + (view === 'first' ? 9 : -6), z, step)
  const camera = fitIso(opening, innerWidth / innerHeight, PLAN_LOOK.openingRoom)
  console.log('Lens', camera.step, 'half height', halfHeight(camera.step), 'target', camera.target.x, camera.target.z)
  const entities = [...original.entities]
  if (!view.endsWith('before')) {
    entities.push(...arrivalPieces(x, z, 'builder'))
    landing(x)
  }
  mountBuilder(host).draw({ ...original, entities, opening }, seconds)
  if (far || view === 'court') overlay.hidden = true
  if (view === 'first') {
    // Preserve both names for the builder's first walk. Lift off the roofs.
    const [visitor, lab] = overlay.querySelectorAll<HTMLElement>('.dp-label.place')
    visitor!.style.translate = '-72px -82px'
    lab!.style.translate = '0 -87px'
  }
}

async function night(lens: NightView) {
  const { door } = await park()
  const scenery = breachScenery(door.level, door.park, door.risk)
  const hall = scenery.entities.find(e => e.asset === 'building.visitor-center')!
  const x = hall.at.x
  const ring = vergeTiles(SITE.width, SITE.height, cellX(door.park.visitorCenter))
  const entities = [...scenery.entities, ...arrivalPieces(x, z, 'breach', 1)]
  for (const t of ring.filter(t => t.j === SITE.height && Math.abs((t.i + 0.5) * M - x) < 72)) {
    entities.push({
      ...hall, key: 'border:' + t.i, asset: 'ground.verge', variant: t.variant,
      at: { x: (t.i + 0.5) * M, y: 0, z: z + M / 2 }, facing: t.yaw,
    })
  }
  const gap = M - PLAN_LOOK.verge.hallDepthPerScale * hall.scale
  entities.push({
    ...hall, key: 'border:join', asset: 'ground.path', at: { x, y: PLAN_LOOK.verge.approachY, z: z - gap / 2 },
    length: PLAN_LOOK.verge.approachWidth, scale: gap / M, variant: 0,
  })
  const screen = mountFirstPerson(host, { ...scenery, entities })
  const original = breachView(door, [])
  // X, Z, aim X, aim Z and pitch. Walk looks through the one missing pane
  // from the hall's path cell. West is on the grass. Only the camera moves.
  const [dx, dz, aimX, aimZ, pitch] = ({
    walk: [-0.38, siteGateZ - Math.sqrt(900 - 0.38 ** 2), 0.92, siteGateZ, 0.013],
    west: [-25, siteGateZ - Math.sqrt(900 - 25 ** 2), 0, siteGateZ, 0.06],
    forecourt: [-0.8, -7.8, 0, siteGateZ, 0.126],
    kerb: [1.25, 24.85, 4.2, siteGateZ, 0.052],
    stop: [2.75, 16.1, -2.28, 22.5, -0.082],
    bays: [-3.1, 35.1, -9.6, 43, -0.09],
  } as const satisfies Record<NightView, readonly number[]>)[lens]
  const camera = {
    ...original.camera, at: { x: x + dx, y: PLAYER.eyeHeight, z: z + dz },
    yaw: Math.atan2(dx - aimX, dz - aimZ), pitch, walked: 0,
  }
  screen.draw({ ...original, camera }, seconds)
  overlay.hidden = true
}

if (isNight(view)) await night(view)
else await plan()
stage.render()
window.__viewerReady = true
addEventListener('keydown', e => {
  if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
  const i = (views.indexOf(view) + (e.key === 'ArrowLeft' ? -1 : 1) + views.length) % views.length
  params.set('view', views[i]!)
  location.search = params.toString()
})
