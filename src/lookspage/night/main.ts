import * as T from 'three'
import { assetSpec, type AssetName } from '../../contract/asset-names.ts'
import { getAsset } from '../../assets/registry.ts'
import { Cut, ink, paper, tile, lookStock, worldLights, type Light } from '../../assets/looks/brochure/index.ts'
import { PLAYER } from '../../core/data/breach.ts'
import { NIGHT_PRINT } from '../../core/data/look.ts'
import { breachScenery, breachView, stationLit } from '../../core/view/firstPersonView.ts'
import { createEntityLayer } from '../../game/render/entities.ts'
import { createNightPrint } from '../../game/scene/print.ts'
import { createBriefLights } from '../../game/scene/brief.ts'
import { createMovingLights, createNightLight, entityLights } from '../../game/scene/night.ts'
import { createFarPoints, farLights, type FarLight } from '../../game/scene/points.ts'
import { parkTurn } from './park.ts'
import { marks } from './signs.ts'
import { groups, views } from './views.ts'

const params = new URLSearchParams(location.search)
const before = params.has('baseline')
const renderer = new T.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true })
document.body.append(renderer.domElement)
const print = createNightPrint(renderer)
print.fit(960, 540)
const stock = lookStock('breach')
const scene = new T.Scene()
const { near, far, fovDegrees } = NIGHT_PRINT
const camera = new T.PerspectiveCamera(fovDegrees, 16 / 9, near, far)
let time = Number(params.get('t') ?? .48)
const old = createFarPoints(print.viewport, print.depth)
const eye = PLAYER.eyeHeight
scene.add(stock.atmosphere(), camera)
const set = new T.Group()
scene.add(set)
const release: (() => void)[] = []
const fixtures: Light[] = [], original: FarLight[] = []

function place(asset: AssetName, x = 0, z = 0, clip = '', yaw = 0, y = 0) {
  const a = getAsset(asset, assetSpec(asset).size, 0, 'breach')
  a.root.position.set(x, y, z)
  a.root.rotation.y = yaw
  if (clip) a.setPose(clip, time)
  set.add(a.root)
  release.push(() => a.dispose())
  const local = worldLights(a.root)
  fixtures.push(...local)
  for (const [u, v, w, power] of local) {
    if (asset === 'marker.relay') original.push([u, v, w, clip === 'on' ? 'relayOn' : 'relayDead'])
    else if (!['building.strongpoint', 'building.bunker', 'relay.box', 'fence.electric', 'fence.broken'].includes(asset))
      original.push([u, v, w, power < 0 ? 'beacon' : 'lamp'])
  }
  return a.root
}

function aim(x: number, z: number, targetX: number, targetY: number, targetZ: number, floor = 0) {
  camera.position.set(x, floor + eye, z)
  camera.lookAt(targetX, targetY, targetZ)
}

function turn(index: number) {
  const act = parkTurn()
  const stationary = breachScenery(act.level, act.park, act.risk).entities
  const view = breachView(act, [])
  const { x, z } = act.breach.player.at
  const yaw = index * Math.PI / 4
  aim(x, z, x + Math.sin(yaw), eye, z - Math.cos(yaw))
  const scenery = stationary.map(e => {
    if (before || e.asset !== 'station.security') return e
    // R116: a station is lit by its power, not by anyone waiting in it.
    const lit = act.level.stations.some(s => 'station:' + s.cell === e.key && stationLit(act.level, act.breach, s.cell))
    return { ...e, clip: lit ? 'staffed' as const : 'empty' as const }
  })
  const moving = view.entities.filter(e => !e.key.startsWith('held:') && (before || !e.key.startsWith('member:')))
  const night = createNightLight(print.viewport, scenery)
  const layer = createEntityLayer(set, { look: 'breach', shareStill: true, prepare: night.apply })
  const entities = scenery.concat(moving)
  layer.sync(entities.filter(e => e.asset.startsWith('ground.') ||
    Math.hypot(e.at.x - x, e.at.z - z) < far + Math.max(e.length ?? 0, ...assetSpec(e.asset).size) * e.scale))
  const brief = createBriefLights(scenery).frame(view, camera.position, time)
  night.frame(view.lamps, brief, camera.position, time, createMovingLights()(moving))
  original.push(...farLights(night.carried, view.lamps, moving))
  for (const e of entities) fixtures.push(...entityLights(e))
  release.push(() => { layer.dispose(); night.dispose() })
}

function breaker(on: boolean, rig: boolean) {
  const clip = on ? 'on' : 'dead'
  if (rig) place('platform.viewing')
  place('marker.relay', 0, 0, clip)
  place('relay.box', 0, 0, clip)
  if (!rig) return
  for (const x of [15, 39, 63]) place('prop.lamp', x, 4, clip)
  if (before) return
  // The level must supply the run from the right shoe to the actual circuit.
  const m = new Cut(stock)
  m.surface = tile.leaflet
  m.beam(ink, [1.2, .085, .32], [2.21, .085, .32], .14)
  m.beam(ink, [2.14, .085, .32], [2.14, .085, 4], .14)
  m.beam(ink, [2.07, .085, 4], [63, .085, 4], .14)
  for (const z of [.64, 1.89, 3.14]) m.beam(paper, [2.14, .085, z], [2.14, .085, z + .19], .15)
  for (let i = 3; i < 12; i++) m.beam(paper, [i, .085, 4], [i + .2, .085, 4], .15)
  const cable = m.finish(false)
  set.add(cable)
  release.push(() => cable.geometry.dispose())
}

// Normal distance to the visible face. For a curved or animated part, measure
// the first actual triangle at the named height, then set the lens back.
function close(subject: string, d: number) {
  if (subject.endsWith('-leg') || subject.endsWith('-hide')) {
    const [species, part] = subject.split('-')
    const animal = place(('animal.' + species) as AssetName, 0, 0, 'idle')
    const flank = part === 'hide'
    const z = flank ? (species === 'apex' ? 1.54 : .12) :
      species === 'diplodocus' ? -1.94 : species === 'stegosaurus' ? -.8 : species === 'triceratops' ? -1.1 : .69
    const y = flank ? (species === 'apex' ? 2.79 : species === 'diplodocus' ? 2.74 : 2) :
      species === 'diplodocus' || species === 'apex' ? 1.65 : 1.19
    animal.updateMatrixWorld(true)
    const hit = new T.Raycaster(new T.Vector3(6, y, z), new T.Vector3(-1, 0, 0)).intersectObject(animal)[0]
    if (!hit) throw Error('Missed ' + subject)
    aim(hit.point.x + d, z, hit.point.x, y, z)
    return
  }
  const front = (x: number, z: number, y: number = eye) => aim(x, z + d, x, y, z)
  switch (subject) {
    case 'inside-wall':
      place('station.security', 0, 0, 'empty')
      aim(2.78 - d, 0, 2.78, eye, 0)
      break
    case 'outside':
      place('station.security', 0, 0, 'empty')
      aim(3.2 + d, 0, 3.2, 1.91, 0)
      break
    case 'dome':
      place('building.bunker', 0, 0, 'breached')
      aim(7.3 + d, 0, 7.3, eye, 0)
      break
    case 'lab':
      place('building.lab')
      front(-8.92, 5.085)
      break
    case 'gate': place('gate.pen', 0, 0, 'closed'); front(3.36, .695); break
    case 'electric': place('fence.electric', 0, 0, 'on'); front(-3.84, .25); break
    case 'heavy': place('fence.heavy'); front(3.63, .675); break
    case 'broken': place('fence.broken'); front(3.65, -.17); break
    case 'wire': place('fence.wire'); front(3.33, .1, .97); break
    case 'rail': place('fence.light'); front(0, .125, 1.36); break
    case 'platform': place('platform.viewing'); front(1.57, 1.845); break
    case 'post': place('prop.lamp', 0, 0, 'dead'); front(0, .12); break
    case 'rig': breaker(false, false); front(.94, -.268); break
    case 'box': breaker(false, false); front(0, .45, 1.35); break
    default: throw Error('Unknown surface ' + subject)
  }
}

function studio(name: string) {
  place('ground.park')
  const [kind, at] = name.split('-')
  const d = Number(at)
  if (kind === 'near') return close(name.slice(5, name.lastIndexOf('-')), Number(name.split('-').at(-1)))
  const across = ['hold', 'walk', 'feed', 'hand'].includes(at!)
  place('ground.path', 0, 0, '', across ? Math.PI / 2 : 0, .02).scale.set(.34, 1, 3)
  switch (kind) {
    case 'walk':
      place('prop.lamp', 0, 0, 'on')
      aim(0, d, 0, 3.7, 0)
      break
    case 'fence':
      for (const x of [-16, -8, 0, 8, 16]) place('fence.electric', x + 3.52, -.4, 'on')
      aim(0, d, 0, 2.4, 0)
      break
    case 'fault': case 'live':
      breaker(kind === 'live', isNaN(d))
      if (at === 'hand') aim(0, 1.82, 0, 1.36, 0)
      else if (at === 'hold') aim(-1.37, 2.61, 1.36, 1.54, 1.063)
      else if (at === 'feed') aim(-1.37, 2.61, 2.14, .28, 1.39)
      else aim(0, d || 10, 0, 5.32, 0)
      break
    case 'staffed': case 'shelter':
      place('station.security', 0, 0, kind === 'staffed' ? 'staffed' : 'empty')
      if (at === 'counter') aim(-1.58, -.14, .61, 1.71, 1.18, .29)
      else if (at === 'door') aim(-1.77, 2.12, -.94, 1.38, -1.6)
      else if (at === 'inside') aim(-.86, 1.18, -.56, 1.45, -1.52, .29)
      else aim(.85, 2.19 + d, 0, 1.93, 0)
      break
    case 'command':
      place('building.bunker', 0, 0, 'breached', Math.PI)
      aim(0, d === 10 ? 17.1 : d, 0, 2.45, 7.1)
      break
    case 'visitor':
      place('building.visitor-center')
      aim(1.6, 7.1 + d, 0, 5.1, 6)
      break
    case 'rescue':
      place('building.strongpoint', 0, 0, 'closed')
      if (d === 10) aim(-6.56, -16.56, -6.56, 10.4, -6.56)
      else aim(-6.56, d - 6.56, -6.56, 8.84, -6.56)
      break
    case 'lock': case 'stairs': case 'pad':
      place('building.strongpoint', 0, 0, kind === 'lock' ? 'closed' : 'open')
      if (kind !== 'lock') place('vehicle.helicopter', 0, 0, 'idle', 0, 8.01)
      if (kind === 'pad') aim(5.5, 7.2, 0, 9.76, 0, 8.01)
      else aim(0, 19.7, 0, 3.08, 9.7)
      break
    default: throw Error('Unknown view ' + name)
  }
}

function expose(name: string) {
  fixtures.length = original.length = 0
  if (name.startsWith('turn-')) turn(Number(name.slice(5)))
  else {
    studio(name)
    const flat = ([x, , z]: Light) => (camera.position.x - x) ** 2 + (camera.position.z - z) ** 2
    stock.setLights({ ...NIGHT_PRINT.lighting, lamps: fixtures.sort((a, b) => flat(a) - flat(b)), time, viewport: [320, 180] })
  }
  if (before) {
    old.set(original, time)
    print.over.add(old.object)
  }
  const done = before ? () => old.object.removeFromParent() : marks(print, camera, fixtures, time)
  print.render(scene, camera)
  done()
  set.clear()
  for (const dispose of release.splice(0)) dispose()
  document.title = 'Night · ' + name
  return renderer.domElement.toDataURL()
}

declare global { interface Window { nightShot: typeof expose } }
window.nightShot = expose
let index = Math.max(0, views.indexOf(params.get('view') ?? 'turn-0'))
// B toggles the archived control at exactly the same crop. The control
// build itself needs only the page sources, before the plates exist.
const negatives = import.meta.glob<string>('../../../docs/art/looks/brochure/night/*.png', { import: 'default' })
const control = document.createElement('canvas')
control.width = 320
control.height = 180
control.style.width = '960px'
control.style.height = '540px'
control.style.display = 'none'
document.body.append(control)
let compare = params.has('before')
async function show() {
  const name = views[index]!
  const [group, names] = Object.entries(groups).find(([, list]) => list.includes(name))!
  const file = group + (name.startsWith('near-') ? '' : '-before') + '.png'
  const load = negatives['../../../docs/art/looks/brochure/night/' + file]
  if (compare && load) {
    const sheet = new Image()
    sheet.src = await load()
    await sheet.decode()
    if (!compare || views[index] !== name) return
    const cols = group === 'turn' ? 2 : 3, i = names.indexOf(name)
    control.getContext('2d')!.drawImage(sheet, i % cols * 322 + 1, Math.floor(i / cols) * 182 + 1, 320, 180, 0, 0, 320, 180)
    document.title = 'Before · ' + name
    renderer.domElement.style.display = 'none'
    control.style.display = 'block'
  } else {
    renderer.domElement.style.display = 'block'
    control.style.display = 'none'
    expose(name)
  }
  window.__viewerReady = true
}
void show()
window.addEventListener('keydown', e => {
  if (e.repeat) return
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft')
    index = (index + (e.key === 'ArrowRight' ? 1 : -1) + views.length) % views.length
  else if (e.key.toLowerCase() === 'b') compare = !compare
  else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') time = Math.max(0, time + (e.key === 'ArrowUp' ? .25 : -.25))
  else return
  void show()
})
