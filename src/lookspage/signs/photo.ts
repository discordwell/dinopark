import * as T from 'three'
import { assetSpec, type AssetName } from '../../contract/asset-names.ts'
import type { EntityView, GuestView, PenPlan } from '../../contract/view.ts'
import {
  exhibitPieces,
  gateSign,
  handPreview,
  lookStock,
  penDisplay,
  penPlaque,
  sceneBanner,
  sceneTags,
  spaceSigns,
  worldLights,
  type Stars,
  type SceneTag,
} from '../../assets/looks/brochure/index.ts'
import { getAsset } from '../../assets/registry.ts'
import { SPECIES } from '../../core/data/species.ts'
import { penId } from '../../core/ids.ts'
import { roam } from '../../game/builder/roam.ts'
import { createTopDownScene } from '../../game/builder/topDownScene.ts'
import { createStage } from '../../gfx/stage.ts'
import { applyIso, createIsoCamera, stepFor } from '../../gfx/rigs/iso.ts'
import { survey } from './survey.ts'

const time = 1.14
const c = (i: number, j: number, y = 0) => ({ x: 348 + 24 * i, z: 228 + 24 * j, y })
const names = ['Hazel', 'Fig', 'Juno', 'Pippin', 'Bramble', 'Otto']
const subjects = [
  'gallimimus',
  'velociraptor',
  'dilophosaurus',
  'stegosaurus',
  'gallimimus',
  'triceratops',
] as const
const stars: Stars[] = [0, 2, 3, 1, 3, 1]
const gates = [c(-4, -1.5), c(0, -1.5), c(4, -1.5), c(-4.5, 2.5), c(0, 2.5), c(4.5, 2.5)]
const spot = c(0, 0, 2.83)
const hand = {
  spot,
  seen: [c(-3, -2), c(0, -3), c(3, -3)],
  spoils: [c(-1, 1), c(2, 0, 3)],
  path: {
    cells: [c(0, 0), c(0, 1), c(1, 1), c(2, 1), c(3, 1), c(4, 1), c(4, 2)],
    price: '$3M',
    ticket: c(3, 1),
  },
  lane: {
    cells: [c(-1, 1), c(-2, 1), c(-3, 1), c(-3, 0), c(-4, 0), c(-5, 0)],
    price: '$2M',
    ticket: c(-3, 0),
  },
  stars: 2 as const,
  guests: 270,
}

export function expose(view: string) {
  if (view.startsWith('night')) return night(view)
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
    { width: 30, height: 20, cellWorldMetres: 24 },
  )
  if (view.startsWith('survey')) return survey(scene, stage, view)
  const control = view.endsWith('control')
  const near = view === 'gates' || view === 'award'
  const banner = view === 'tags' || view === 'scenes'
  const placing = view.startsWith('hand') || view === 'refused' || view === 'six-wide' || control
  const h = near ? 18 : view.endsWith('far') ? 175 : view === 'six-wide' || control ? 273 : 80
  const entities: EntityView[] = [],
    guests: GuestView[] = []
  function put(asset: AssetName, at: ReturnType<typeof c>, opts: Partial<EntityView> = {}) {
    entities.push({
      asset,
      at,
      clip: null,
      clipTime: time,
      variant: 0,
      key: String(entities.length),
      facing: 0,
      length: null,
      tint: 'none',
      scale: 1,
      ...opts,
    })
  }
  function prop(asset: AssetName, at: ReturnType<typeof c>, variant: number, facing = 0) {
    const obj = getAsset(asset, assetSpec(asset).size, variant)
    obj.root.position.set(at.x, at.y, at.z)
    obj.root.rotation.y = facing
    stage.scene.add(obj.root)
    return obj
  }
  const signs: ReturnType<typeof prop>[] = []
  put('ground.park', { x: 360, y: 0, z: 240 }, { length: 720, scale: 0.75 })
  if (view === 'plots') {
    for (const [i, n] of [3, 4, 5].entries()) {
      const a = [-4.5, 0, 5.5][i]!
      prop('prop.plot', c(a, -a), n)
      put('prop.lamp', c(a + 0.9, -a + n / 2 + 0.27), { clip: 'on' })
      put('plant.areca', c(a - 0.23, -a + n / 2 + 0.9))
      for (let j = 0; j < n; j++)
        put('ground.path', c(a + j - (n - 1) / 2, -a + (n + 1) / 2, 0.04), { variant: 10 })
    }
    scene.frame(time, { entities, guests, marks: [], pens: [] })
    const camera = createIsoCamera()
    applyIso(camera, { target: c(1, -1), step: stepFor(170) }, 1.6)
    stage.useCamera(camera)
    stage.render()
    const { calls, triangles } = stage.renderer.info.render
    return { calls, triangles }
  }
  for (const [i, g] of gates.entries()) {
    const species = subjects[i]!,
      s = SPECIES[species],
      span = s.builder.side * 24
    const turned = placing && i === 1
    const front = turned ? -Math.PI / 2 : placing && i === 4 ? Math.PI / 2 : i < 3 ? 0 : Math.PI
    const x = g.x - span / 2,
      z = g.z - (i < 3 ? span : 0)
    const hinge = turned
      ? c(-1.5, -3)
      : placing && i === 4
        ? c(1.5, 4)
        : { ...g, x: g.x - (span % 16 === 0 ? 4 : 0) }
    const p: PenPlan = {
      x,
      z,
      span,
      species,
      pen: penId(i),
      tier: 1,
      animal: 'pen:' + i + ':animal',
      watched: false,
      unseen: false,
      hungry: false,
      defectFound: false,
      feeding: null,
      weekChance: 0,
      breakoutCostM: 0,
    }
    const a = roam(p, time),
      d = penDisplay(species, p, a, h)
    put(
      s.asset,
      { x: a.x, z: a.z, y: 0 },
      {
        variant: d.variant,
        clip: a.clip,
        clipTime: a.clip === 'walk' ? time * d.walkRate : time,
        scale: d.scale,
        facing: d.facing,
      },
    )
    entities.push(...exhibitPieces(species, p, i))
    for (let u = 4; u < span; u += 8)
      for (const [dx, dz, facing] of [
        [u, 0, Math.PI],
        [u, span, 0],
        [0, u, -Math.PI / 2],
        [span, u, Math.PI / 2],
      ] as const) {
        if (
          facing === front &&
          (Math.abs(front) === Math.PI / 2 ? dz : dx) === span / 2 - (span % 16 === 0 ? 4 : 0)
        )
          continue
        put(
          i === 1 ? 'fence.heavy' : i === 2 ? 'fence.electric' : 'fence.wire',
          { x: x + dx, y: 0, z: z + dz },
          { facing },
        )
      }
    put('gate.pen', hinge, {
      variant: control ? penPlaque(species, i + 1, !stars[i]) : 1801 + i,
      clip: 'closed',
      facing: front,
    })
    if (!control)
      signs.push(
        prop('prop.sign.gate', { ...hinge, y: 5.15 }, gateSign(species, names[i]!, stars[i]!), front),
      )
  }
  function walk(i: number, j: number) {
    put('ground.path', c(i, j, 0.04), { variant: 10 })
    if (i % 2 === 0) put('prop.lamp', c(i - 0.37, j + 0.24), { clip: 'on' })
    if (i % 3 === 0) put('plant.areca', c(i + 0.21, j - 0.27))
    if (i % 3 === 1) put('prop.bench', c(i, j + 0.27))
    for (let k = 0; k < 3; k++)
      guests.push({
        x: c(i, j).x + 7 * k - 7,
        z: c(i, j).z + Math.cos(i + j + k),
        variant: (i + 12 + k * 5) % 12,
        facing: k % 2 ? -1.57 : 1.57,
      })
  }
  for (let i = -7; i <= 7; i++) {
    if ((!placing || i <= -6 || i >= 5) && i !== 2) walk(i, 0)
    if (i >= 4 && !placing) walk(i, 1)
    if (i >= -1 || i === -5) walk(i, 2)
  }
  for (const i of [-7, -6, -5, -4, -3, -2, -1])
    if (!placing || i === -1)
      put('ground.service-road', c(i, 1, 0.03), { variant: i === -1 ? (placing ? 5 : 8) : 10 })
  put('station.security', c(2, 0), { variant: 12, scale: 2.3 })
  if (placing) {
    if (view === 'refused') put('ground.water', c(0, 0, 0.01), { variant: 0 })
    else put('platform.viewing', c(0, 0))
    if (!control)
      stage.scene.add(
        handPreview(view === 'refused' ? { spot, reason: 'NEEDS DRY LAND' } : hand, (2 * h) / 900).root,
      )
  } else if (!banner) {
    for (const i of [0, 4]) put('platform.viewing', c(i, -1), { facing: Math.PI })
  }
  const centres: ReturnType<typeof c>[] = []
  if (banner) {
    function deck(i: number, j: number, tag: SceneTag, count: 1 | 2 | 3) {
      const centre = c(i, j)
      centres.push(centre)
      put('platform.viewing', centre)
      signs.push(prop('prop.sign.scene', centre, sceneBanner(tag, count)))
    }
    if (view === 'scenes') {
      deck(-4, 0, 'hunters', 1)
      deck(0, 0, 'hunters', 2)
      deck(4, 0, 'hunters', 3)
    } else for (const [i, tag] of sceneTags.entries()) deck((i % 3) * 4 - 4, i < 3 ? -1 : 2, tag, 3)
  }
  spaceSigns(
    signs.map((s) => s.root),
    view === 'tags' ? 36 : h,
    900,
  )
  scene.frame(time, { entities, guests, marks: [], pens: [] })
  const camera = createIsoCamera()
  stage.useCamera(camera)
  const canvas = stage.renderer.domElement
  function take(target: ReturnType<typeof c>, half = h) {
    applyIso(camera, { target, step: stepFor(half) }, 1.6)
    stage.render()
    const { calls, triangles } = stage.renderer.info.render
    return { calls, triangles }
  }
  if (!near && view !== 'tags') return take(c(0, 0.5))
  // Contact prints crop the middle of the original exposures, pixel for pixel.
  const sheet = document.createElement('canvas')
  sheet.width = 1440
  sheet.height = 900
  const ctx = sheet.getContext('2d')!
  ctx.fillStyle = '#123849'
  ctx.fillRect(0, 0, 1440, 900)
  let calls = 0,
    triangles = 0
  const targets =
    view === 'tags'
      ? centres
      : view === 'award'
        ? Array(4).fill(gates[2])
        : [gates[0]!, gates[3]!, gates[1]!, gates[2]!]
  const cols = targets.length / 2,
    w = 1440 / cols
  for (const [i, p] of targets.entries()) {
    if (view === 'award') signs[2]!.setPose('earn', [0, 0.13, 0.35, 0.58][i]!)
    const frame = take({ ...p, x: p.x - 6, z: p.z - 6 }, view === 'tags' ? 36 : h)
    calls = Math.max(calls, frame.calls)
    triangles = Math.max(triangles, frame.triangles)
    ctx.drawImage(
      canvas,
      722 - w / 2,
      227,
      w - 4,
      446,
      (i % cols) * w + 2,
      Math.floor(i / cols) * 450 + 2,
      w - 4,
      446,
    )
  }
  canvas.replaceWith(sheet)
  return { calls, triangles }
}

function night(view: string) {
  const renderer = new T.WebGLRenderer({ preserveDrawingBuffer: true })
  renderer.setSize(288, 180, false)
  const canvas = renderer.domElement
  canvas.style.cssText = 'display:block;width:100vw;height:100vh;image-rendering:pixelated'
  document.body.append(canvas)
  const shop = lookStock('breach'),
    scene = new T.Scene(),
    camera = new T.PerspectiveCamera(52, 1.6, 0.09, 34)
  scene.add(shop.atmosphere())
  function prop(asset: AssetName, x: number, y: number, z: number, variant = 0, clip = 'idle') {
    const a = getAsset(asset, assetSpec(asset).size, variant, 'breach')
    a.setPose(clip, time)
    a.root.position.set(x, y, z)
    scene.add(a.root)
  }
  prop('ground.park', 0, 0, 0)
  for (const z of [12, 36]) prop('ground.path', 0, 0.04, z, 5)
  for (const i of [-1, 1]) {
    prop('prop.lamp', i * 5.4, 0, 7 + i * 3, 0, 'on')
    prop('plant.areca', i * (view === 'night-plot' ? 16 : 10), 0, 8 + i)
    prop('plant.sea-almond', i * 14, 0, -4)
    if (view !== 'night-plot') for (let j = 1; j < 4; j++) prop('fence.heavy', i * 8 * j, 0, 0)
  }
  if (view === 'night-plot') {
    prop('prop.plot', 0, 0, -36, 3)
    camera.position.set(-10.8, 1.65, 12)
    camera.lookAt(-9, 3.1, 0)
  } else if (view === 'night-gate') {
    prop('gate.pen', 0, 0, 0, 102, 'open')
    prop('prop.sign.gate', 0, 5.15, 0, gateSign('velociraptor', 'Fig', 2))
    camera.position.set(-1, 1.65, 12)
    camera.lookAt(0, 4.4, 0)
  } else {
    prop('platform.viewing', 0, 0, 0)
    prop('marker.relay', 0, 0, 0, 0, 'on')
    prop('relay.box', 0, 0, 0, 0, 'on')
    prop('prop.sign.scene', 0, 0, 0, sceneBanner('hunters', 3))
    camera.position.set(2, 1.65, 19)
    camera.lookAt(0, 7.6, 0)
  }
  const lamps = scene.children.flatMap((o) => worldLights(o))
  shop.setLights({ time, lamps, eye: 0.72, fog: [10, 34], viewport: [288, 180], print: true })
  renderer.render(scene, camera)
  const { calls, triangles } = renderer.info.render
  return { calls, triangles }
}
