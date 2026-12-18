import * as T from 'three'
import {
  arrivalPieces,
  commandGlow,
  commandReach,
  serviceApproaches,
  servicePad,
  exhibitPieces,
  leftPieces,
  lookStock,
  meadowPieces,
  walkPieces,
  worldLights,
  type Light,
} from '../../assets/looks/brochure/index.ts'
import { type AssetName } from '../../contract/asset-names.ts'
import type { EntityView, GuestView, PenPlan } from '../../contract/view.ts'
import { penId } from '../../core/ids.ts'
import { SPECIES } from '../../core/data/species.ts'
import { createTopDownScene } from '../../game/builder/topDownScene.ts'
import { createEntityLayer } from '../../game/render/entities.ts'
import { createStage } from '../../gfx/stage.ts'
import { applyIso, createIsoCamera, halfHeight } from '../../gfx/rigs/iso.ts'
import { morning } from '../land/parks.ts'
import { residents, type Resident } from './views.ts'

declare global {
  interface Window {
    exhibitCount: { triangles: number; calls: number }
  }
}

const time = 1.14
const entities: EntityView[] = [],
  pens: PenPlan[] = [],
  guests: GuestView[] = []
const at = (x: number, z: number, y = 0) => ({ x, y, z })
function put(asset: AssetName, x: number, z: number, more: Partial<EntityView> = {}, y = 0) {
  entities.push({
    asset,
    at: at(x, z, y),
    key: String(entities.length),
    facing: 0,
    clip: null,
    clipTime: time,
    scale: 1,
    length: null,
    tint: 'none',
    ...more,
  })
}

const gates: { x: number; z: number }[] = []
function enclosure(species: Resident, id: number, x: number, z: number, night: boolean, south = false) {
  const cells = species === 'compy' ? 3 : SPECIES[species].builder.side
  const span = cells * 24,
    mid = span / 2,
    gx = x + 12,
    gz = z + (south ? span : 0)
  const tier = species === 'tyrannosaurus' ? 3 : species === 'dilophosaurus' ? 2 : 1
  const animal = 'pen:' + id + ':animal'
  const pen: PenPlan = {
    pen: penId(id),
    species: species === 'compy' ? 'gallimimus' : species,
    x,
    z,
    span,
    tier,
    animal,
    watched: false,
    defectFound: false,
    hungry: false,
    unseen: false,
    feeding: null,
    weekChance: 0,
    breakoutCostM: 0,
  }
  gates.push({ x: gx, z: gz })
  entities.push(...exhibitPieces(species, pen, id))
  if (!night) {
    pens.push(pen)
    put(species === 'compy' ? 'animal.compy' : SPECIES[species].asset, x + mid, z + mid, {
      key: animal,
      clip: 'idle',
    })
  }
  const fence = tier === 3 ? 'fence.heavy' : tier === 2 ? 'fence.electric' : 'fence.wire'
  for (let i = 0; i < cells * 3; i++) {
    const u = i * 8 + 4
    for (const [a, b, facing] of [
      [u, 0, Math.PI],
      [u, span, 0],
      [0, u, -Math.PI / 2],
      [span, u, Math.PI / 2],
    ] as const) {
      if (x + a === gx && z + b === gz)
        put('gate.pen', gx, gz, { variant: id + (night ? 100 : 0), facing, clip: night ? 'open' : 'closed' })
      else if (!night) put(fence, x + a, z + b, { facing })
      else if (i % 3 === 1) put('fence.broken', x + a, z + b, { facing, variant: 1 })
    }
  }
  if (night) put('prop.lamp', gx - 5, gz - 3, { clip: 'on' })
  return mid
}

function avenue(x: number, z: number, count: number) {
  const key = 'avenue' + x + ':' + z
  const path = [at(x, z, 0.04), at(x + 24 * count, z, 0.04)]
  const clear = (p: { x: number }, r: number) =>
    gates.every((g) => Math.abs(p.x - g.x) > 5 + r || Math.abs(g.z - z) > 20)
  const seats = leftPieces(key, path, 'builder', 0, clear)
  entities.push(...seats, ...walkPieces(key, path, 'builder', clear, seats))
  for (let i = 0; i < count; i++) {
    const a = x + 12 + 24 * i
    put('ground.path', a, z, { variant: 10 }, 0.04)
    put('prop.lamp', a + 6, z - 5.4, { clip: 'on' })
    if (i % 3 === 1) put('plant.areca', a + 6, z + 8.6)
    for (let j = 0; j < 4; j++)
      guests.push({
        x: a - 11 + j * 6,
        z: z + Math.sin(i + j),
        facing: j % 2 ? 1.57 : -1.57,
        variant: (i * 4 + j) % 12,
      })
  }
}

function command(night: boolean) {
  put('building.bunker', 420, 204, {
    variant: night ? 0 : 1,
    clip: night ? 'breached' : 'closed',
    scale: night ? 1 : 1.29,
  })
  if (night) {
    entities.push(servicePad(entities.at(-1)!))
    put('ground.service-road', 420, 236, { length: 6, scale: 48 / 24 })
    put('prop.lamp', 415, 223, { clip: 'on' })
    return
  }
  for (let x = 12; x < 720; x += 24) put('ground.water', x, 108, { variant: 10 }, 0.01)
  put('building.bunker', 324, 204, { clip: 'closed', scale: 1.29 })
  for (const x of [324, 420]) for (let i = 1; i <= 3; i++) put('ground.service-road', x, 204 + i * 24, {}, 0.03)
  avenue(216, 300, 14)
  for (let i = 0; i < 8; i++) put('plant.sea-almond', 348 + 4 * i, 144 + 13 * Math.sin(i), { variant: i % 3 })
}

function day(view: string) {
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
  const { site, frame } = morning()
  const scene = createTopDownScene(host, site)
  const seat = view === 'command' || view === 'reach'
  const plaza = view === 'plaza'
  let target = { x: 360, z: 240 },
    step = view === 'wide' ? 8 : 6
  if (plaza) entities.push(...frame.entities)
  else put('ground.park', 360, 240, { length: 720, scale: 480 / 640 })
  if (seat) {
    command(false)
    target = { x: 392, z: 204 }
    step = view === 'reach' ? 6 : 5
  } else if (!plaza) {
    const one = residents.find((s) => s === view)
    if (one) {
      const mid = enclosure(one, residents.indexOf(one) + 1, 288, 192, false)
      target = { x: 288 + mid, z: 192 + mid }
      step = mid > 36 ? 3 : 2
      avenue(216, 180, 11)
      avenue(216, 204 + 2 * mid, 11)
    } else {
      enclosure('stegosaurus', 1, 192, 144, false, true)
      enclosure('velociraptor', 3, 312, 168, false, true)
      enclosure('velociraptor', 4, 408, 168, false, true)
      enclosure('diplodocus', 5, 168, 264, false)
      enclosure('dilophosaurus', 6, 312, 264, false)
      enclosure('tyrannosaurus', 7, 408, 264, false)
      avenue(144, 252, 17)
      avenue(144, 132, 17)
      avenue(144, 396, 17)
      for (let i = 0; i < 30; i++) put('ground.water', 12 + 24 * i, 84, { variant: 10 }, 0.01)
      for (let i = 0; i < 4; i++) put('ground.service-road', 564, 156 + 24 * i, {}, 0.03)
      put('building.strongpoint', 564, 132, { clip: 'closed' })
      entities.push(...frame.entities.filter((e) => e.key.startsWith('building:')))
      entities.push(...meadowPieces(30, 20, 1, (x, z) => (x < 5 || x > 24) && z !== 3))
      for (let i = 0; i < 36; i++)
        put('plant.sea-almond', (i % 2 ? 80 : 637) + 24 * Math.sin(i), 150 + ((19 * i) % 232), { variant: i % 3 })
      if (view === 'neighbours') {
        target = { x: 396, z: 204 }
        step = 4
      }
    }
  }
  const h = halfHeight(step) * 0.76 * Math.SQRT2
  if (seat) {
    const ring = commandGlow()
    ring.position.set(420, 0.09, 204)
    stage.scene.add(ring)
    if (view === 'reach') {
      const rule = commandReach(
        { x: 420, z: 204, span: 24, watchMetres: 108 },
        (x, z) =>
          Math.abs(z - 108) > 14 &&
          Math.abs(z - 300) > 14 &&
          !(z > 190 && (Math.abs(x - 324) < 14 || Math.abs(x - 420) < 14)),
      )
      if (rule) stage.scene.add(rule)
    }
  }
  scene.frame(time, {
    entities: serviceApproaches(entities),
    pens,
    guests,
    marks: [],
    wayIn: plaza,
    opening: { min: at(target.x - h, target.z - h), max: at(target.x + h, target.z + h) },
  })
  if (!plaza) {
    const camera = createIsoCamera()
    applyIso(camera, { target, step }, innerWidth / innerHeight)
    stage.useCamera(camera)
  }
  stage.render()
  return stage.renderer
}

function night(view: string) {
  const renderer = new T.WebGLRenderer({ preserveDrawingBuffer: true })
  renderer.setSize(288, 180, false)
  document.body.append(renderer.domElement)
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(52, 1.6, 0.09, 34)
  const shop = lookStock('breach')
  scene.add(shop.atmosphere())
  const lamps: Light[] = []
  if (view === 'plaza') {
    entities.push(...arrivalPieces(264, 480, 'breach', 1))
    put('building.visitor-center', 264, 456)
    put('ground.path', 264, 475.5, { length: 22, scale: 9 / 24 }, 0.025)
    camera.position.set(265, 1.65, 499)
    camera.lookAt(263, 0.1, 493)
  } else if (view === 'command') {
    command(true)
    camera.position.set(421.7, 1.65, 228)
    camera.lookAt(420, 0.1, 216)
  } else {
    const species = residents.find((s) => s === view) ?? 'velociraptor'
    const mid = enclosure(species, residents.indexOf(species) + 1, 288, 192, true)
    if (view === 'gate') {
      camera.position.set(297, 1.65, 183)
      camera.lookAt(300, 2.35, 192)
    } else {
      camera.position.set(300, 1.65, 193)
      camera.lookAt(300 + mid * 0.21, 0.67, 204)
    }
  }
  put('ground.park', 360, 240, { length: 720, scale: 480 / 640 })
  const group = new T.Group()
  scene.add(group)
  createEntityLayer(group, { shareStill: true, look: 'breach', instanced: new Set() }).sync(entities)
  for (const root of group.children) lamps.push(...worldLights(root))
  const distance = ([x, , z]: Light) => Math.hypot(camera.position.x - x, camera.position.z - z)
  shop.setLights({ time, viewport: [288, 180], lamps: lamps.sort((a, b) => distance(a) - distance(b)) })
  renderer.render(scene, camera)
  return renderer
}

export function expose(view: string) {
  const renderer = view.startsWith('night-') ? night(view.slice(6)) : day(view)
  const { triangles, calls } = renderer.info.render
  window.exhibitCount = { triangles, calls }
}
