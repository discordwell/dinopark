import * as T from 'three'
import { assetSpec, type AssetName } from '../../contract/asset-names.ts'
import type { EntityView, GuestView, PenPlan } from '../../contract/view.ts'
import {
  penDisplay,
  penPlaque,
  deckPlace,
  exhibitPieces,
  leftPieces,
  lookStock,
  walkPieces,
  tile,
  worldLights,
  type Light,
} from '../../assets/looks/brochure/index.ts'
import { SPECIES } from '../../core/data/species.ts'
import { advanceGame, newGame } from '../../core/game.ts'
import { scriptedInput } from '../../core/scripted/run.ts'
import { builderView } from '../../core/view/builderView.ts'
import { walkers, keepers, entranceStaff } from '../../core/view/guests.ts'
import { seedOf, penId } from '../../core/ids.ts'
import { roam } from '../../game/builder/roam.ts'
import { createTopDownScene, type TopDownScene } from '../../game/builder/topDownScene.ts'
import { createStage, type Stage } from '../../gfx/stage.ts'
import {
  applyIso,
  createIsoCamera,
  halfHeight,
  openingIso,
  isoScreenAt,
  stepFor,
} from '../../gfx/rigs/iso.ts'
import { residents, type Resident } from '../exhibits/views.ts'
import { PANEL_CSS } from '../../game/builder/panels.ts'
import { createEntityLayer } from '../../game/render/entities.ts'

declare global {
  interface Window {
    penPrint: ReturnType<typeof expose>
  }
}

// A second exposure in two flat inks gives a pixel count with the same
// projection and depth tests. Include trampled earth and shadows as bare.
function measure(stage: Stage) {
  const stock = lookStock('builder').stock
  const black = new T.ShaderMaterial({
    vertexShader: stock.vertexShader,
    uniforms: stock.uniforms,
    side: T.DoubleSide,
    fragmentShader: 'void main(){gl_FragColor=vec4(0.,0.,0.,1.);}',
  })
  const animal = new T.MeshBasicMaterial({ color: 0x0000ff, side: T.DoubleSide })
  const floor = new T.ShaderMaterial({
    vertexShader: stock.vertexShader,
    uniforms: stock.uniforms,
    side: T.DoubleSide,
    fragmentShader: `varying vec4 ink;
    void main(){ gl_FragColor = vec4(float(abs(ink.w - ${tile.paddock}.)<.5),0.,0.,1.); }`,
  })
  stage.scene.background = new T.Color(0)
  stage.scene.traverse((o) => {
    if (!(o instanceof T.Mesh)) return
    if (o.material === lookStock('builder').shadow) {
      o.visible = false
      return
    }
    let root: T.Object3D | null = o
    while (root && !root.name.startsWith('animal.') && root.name !== 'ground.exhibit') root = root.parent
    o.material = root?.name === 'ground.exhibit' ? floor : root ? animal : black
  })
  stage.render()
  const gl = stage.renderer.getContext()
  const w = gl.drawingBufferWidth,
    h = gl.drawingBufferHeight
  const pixels = new Uint8Array(w * h * 4)
  gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
  let bare = 0
  const edge: number[][] = []
  for (let y = 0; y < h; y++) {
    let left = w,
      right = -1
    for (let x = 0; x < w; x++) {
      const i = 4 * (y * w + x)
      if (pixels[i]! >= 128) bare++
      if (pixels[i + 2]! >= 128) {
        left = Math.min(left, x)
        right = x
      }
    }
    if (right >= 0) edge.push([left, y], [right, y])
  }
  let diameter = 0
  for (const [x, y] of edge)
    for (const [a, b] of edge) diameter = Math.max(diameter, (x! - a!) ** 2 + (y! - b!) ** 2)
  return { bare: +((100 * bare) / (w * h)).toFixed(1), pixels: Math.round(Math.sqrt(diameter) + 1) }
}

const time = 1.14
const control = new URLSearchParams(location.search).has('before')
const survey = (s: Resident) => [6, 0, 2, 3, 1, 4, 5, 7][residents.indexOf(s)]!
function actor(species: Resident, pen: PenPlan, h: number, seconds = time) {
  const asset = species === 'compy' ? 'animal.compy' : SPECIES[species].asset
  const pose = roam(pen, seconds)
  if (control) {
    const scale = Math.max(1, Math.min(3.2, h / 30, (pen.span * 0.5) / Math.max(...assetSpec(asset).size)))
    return { asset, ...pose, scale, variant: 0, clipTime: seconds }
  }
  const display = penDisplay(species, pen, pose, h)
  return { asset, ...pose, ...display, clipTime: pose.clip === 'walk' ? seconds * display.walkRate : seconds }
}

export function expose(view: string) {
  if (view.startsWith('night-')) {
    return emptyPen(view.slice(6) as Resident)
  }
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
  if (view.startsWith('survey-')) return scriptedPark(scene, stage, view)
  const entities: EntityView[] = [],
    guests: GuestView[] = []
  const near = view.endsWith('-near')
  const h = near
    ? 22
    : view === 'park-six'
      ? 104
      : view.endsWith('-far')
        ? 175
        : view === 'widest'
          ? 273
          : view.endsWith('-open')
            ? 80
            : 12
  const target = { x: 360, z: 240 }
  const put = (asset: AssetName, x: number, z: number, opts: Partial<EntityView> = {}, y = 0) =>
    entities.push({
      key: String(entities.length),
      asset,
      at: { x, z, y },
      clip: null,
      length: null,
      clipTime: time,
      scale: 1,
      facing: 0,
      tint: 'none',
      ...opts,
    })
  put('ground.park', 360, 240, { length: 720, scale: 0.75 })
  function pen(species: Resident, id: number, x: number, z: number, south = false) {
    const span = (species === 'compy' ? 3 : SPECIES[species].builder.side) * 24
    const tier =
      species === 'tyrannosaurus' || species === 'velociraptor' ? 3 : species === 'dilophosaurus' ? 2 : 1
    const p: PenPlan = {
      species: species === 'compy' ? 'gallimimus' : species,
      pen: penId(id),
      tier,
      span,
      x,
      z,
      animal: 'pen:' + id + ':animal',
      watched: false,
      unseen: view === 'unseen',
      hungry: false,
      defectFound: false,
      feeding: null,
      weekChance: 0,
      breakoutCostM: 0,
    }
    const a = actor(species, p, h)
    put(a.asset, a.x, a.z, {
      variant: a.variant,
      clip: a.clip,
      clipTime: a.clipTime,
      scale: a.scale,
      facing: a.facing,
    })
    // The two flocks are a clearance study. All members follow roam,
    // at separate phases. Normal builder pictures keep one resident.
    if (view.startsWith('flock-')) {
      const offsets = species === 'gallimimus' ? [17, 51] : species === 'compy' ? [30, 72] : []
      for (const dt of offsets) {
        const b = actor(species, p, h, time + dt)
        put(b.asset, b.x, b.z, {
          variant: b.variant,
          clip: b.clip,
          clipTime: b.clipTime,
          scale: b.scale,
          facing: b.facing,
        })
      }
    }
    entities.push(...exhibitPieces(species, p, id))
    const gateZ = south ? span : 0
    for (let u = 4; u < span; u += 8) {
      for (const [dx, dz, facing] of [
        [u, 0, Math.PI],
        [u, span, 0],
        [0, u, -Math.PI / 2],
        [span, u, Math.PI / 2],
      ] as const) {
        if (dx === 12 && dz === gateZ)
          put('gate.pen', x + dx, z + dz, {
            variant: control ? id + 1 : penPlaque(species, id + 1, p.unseen),
            facing,
            clip: 'closed',
          })
        else
          put(tier === 3 ? 'fence.heavy' : tier === 2 ? 'fence.electric' : 'fence.wire', x + dx, z + dz, {
            facing,
          })
      }
    }
    return { span, a }
  }
  function walk(x: number, z: number, n: number) {
    const path = [
      { x, y: 0.04, z },
      { x: x + n * 24, y: 0.04, z },
    ]
    const clear = (p: { x: number }, r: number) => Math.abs(p.x - 300) > 6 + r
    const key = 'walk' + z
    const seats = leftPieces(key, path, 'builder', 0, clear)
    entities.push(...seats, ...walkPieces(key, path, 'builder', clear, seats))
    for (let i = 0; i < n; i++) {
      const a = x + 12 + i * 24
      put(
        'ground.path',
        a,
        z,
        { variant: a === 300 && !near && (z === 228 || z === 372) ? (z === 228 ? 14 : 15) : 10 },
        0.04,
      )
      put('prop.lamp', a + 6, z - 5.4, { clip: 'on' })
      if (i % 3 === 1) put('plant.areca', a + 6, z + 8.6)
      for (let j = 0; j < 3; j++)
        guests.push({
          x: a - 10 + 7 * j,
          z: z + Math.sin(i + j),
          variant: (i * 3 + j) % 12,
          facing: j % 2 ? 1.57 : -1.57,
        })
    }
  }
  function deck(x: number, z: number, facing: number) {
    put('platform.deck', x, z, { facing, scale: 1.72, variant: !control && view === 'browse' ? 1 : 0 })
    if (control) return
    const deck = entities.at(-1)!
    const queue = guests.map((g, i) => ({ i, d: Math.hypot(x - g.x, z - g.z) })).sort((a, b) => a.d - b.d)
    for (const j of [0, 1, 2, 3] as const) {
      const { i } = queue[j]!
      guests[i] = { ...guests[i]!, ...deckPlace(deck, j), clip: j % 3 ? 'idle' : 'wave' }
    }
  }
  const species = residents.find((s) => view.startsWith(s + '-'))
  if (species) {
    const { span, a } = pen(species, survey(species), 288, 192)
    const focus = near ? 0.64 : 0
    target.x = 288 + span / 2 + (a.x - 288 - span / 2) * focus
    target.z = 192 + span / 2 + (a.z - 192 - span / 2) * focus
    walk(192, 180, 13)
    walk(192, 204 + span, 13)
  } else if (view === 'plaque' || view === 'unseen' || view === 'deck' || view === 'browse') {
    pen(view === 'browse' ? 'diplodocus' : 'dilophosaurus', 1, 288, 192)
    walk(192, 180, 12)
    target.x = 300
    target.z = 192
    if (view === 'deck' || view === 'browse') {
      deck(324, 185, 0)
      target.x = 324
      target.z = 185
    }
  } else if (view.startsWith('flock-')) {
    pen('compy', 7, 216, 168, true)
    pen('gallimimus', 6, 312, 168, true)
    pen('triceratops', 2, 408, 144, true)
    walk(168, 252, 16)
    walk(168, 132, 16)
    target.x = 352
    target.z = 192
  } else {
    pen('stegosaurus', 0, 192, 120, true)
    pen('velociraptor', 3, 312, 144, true)
    pen('velociraptor', 4, 408, 144, true)
    pen('diplodocus', 5, 168, 240)
    pen('dilophosaurus', 1, 312, 240)
    pen('tyrannosaurus', 2, 408, 240)
    walk(144, 228, 17)
    walk(192, 372, 11)
    put('platform.viewing', 348, 234, { facing: 0 })
    deck(348, 222, Math.PI)
    put('building.visitor-center', 264, 456, { key: 'building:visitorCenter', scale: (48 * 0.86) / 36 })
    put('building.lab', 360, 456, { scale: 1.376 })
    put('building.bunker', 540, 228, { clip: 'closed' })
    put('station.security', 156, 228)
    for (const z of [252, 276, 300, 324, 348, 396, 420]) {
      put('ground.path', 300, z, { variant: z === 420 ? 11 : 5 }, 0.04)
      put('prop.lamp', 294.6, z + 6, { clip: 'on' })
      for (let j = 0; j < 3; j++)
        guests.push({ x: 299 + (j % 2) * 2, z: z - 8 + j * 7, facing: j % 2 ? Math.PI : 0, variant: j + 1 })
    }
    for (const x of [276, 324, 348])
      put('ground.path', x, 420, { variant: x === 276 ? 2 : x === 348 ? 8 : 10 }, 0.04)
    for (const [x, z, facing] of [
      [228, 222, Math.PI],
      [420, 234, 0],
      [468, 222, Math.PI],
    ] as const)
      put('platform.viewing', x, z, { facing })
    if (view === 'park-six') {
      target.x = 339
      target.z = 252
    }
  }
  // Pre-posed sources use the real plan, entity, crowd and shadow passes.
  // Sending the pen records too would regenerate both floor and poses.
  const size = (h * 1.6 * Math.SQRT2 * 1.5) / 2
  scene.frame(time, {
    entities,
    guests,
    pens: [],
    marks: [],
    opening: {
      min: { x: target.x - size, z: target.z + size },
      max: { x: target.x + size, z: target.z - size },
    },
  })
  const camera = createIsoCamera()
  applyIso(camera, { target, step: stepFor(h) }, 1.6)
  stage.useCamera(camera)
  stage.render()
  const { calls, triangles } = stage.renderer.info.render
  if (control && view === 'unseen') {
    const style = document.createElement('style')
    style.textContent = PANEL_CSS
    document.head.append(style)
    const { x, y } = isoScreenAt(camera, 1440, 900, 288 + 72 * 0.18, 192 + 72 * 0.18)
    const label = document.createElement('span')
    label.className = 'dp-label unseen'
    label.style.cssText =
      'position:fixed;--stock:#fff5d5;--alert:#ed4034;left:' + (x - 14) + 'px;top:' + (y - 14) + 'px'
    document.body.append(label)
    return { calls, triangles, data: '' }
  }
  const data = stage.renderer.domElement.toDataURL('image/jpeg', 0.95)
  return { calls, triangles, data, ...(near ? measure(stage) : {}) }
}

// The same survey and number as the daylight plate. Look in from the
// missing animal's open gate, under one ordinary lamp and the R102 eye.
function emptyPen(species: Resident) {
  const renderer = new T.WebGLRenderer({ preserveDrawingBuffer: true })
  renderer.setSize(288, 180, false)
  document.body.append(renderer.domElement)
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(52, 1.6, 0.09, 34)
  const stock = lookStock('breach')
  scene.add(stock.atmosphere())
  const id = survey(species)
  const span = species === 'compy' ? 72 : SPECIES[species].builder.side * 24
  const floor = exhibitPieces(species, { x: 288, z: 192, span }, id)[0]!
  const group = new T.Group()
  scene.add(group)
  createEntityLayer(group, { look: 'breach' }).sync([
    floor,
    {
      ...floor,
      key: 'gate',
      asset: 'gate.pen',
      variant: 101 + id,
      clip: 'open',
      scale: 1,
      facing: Math.PI,
      at: { x: 300, y: 0, z: 192 },
    },
    {
      ...floor,
      key: 'lamp',
      asset: 'prop.lamp',
      variant: 0,
      scale: 1,
      clip: 'on',
      at: { x: 295, y: 0, z: 189 },
    },
    {
      ...floor,
      key: 'lawn',
      asset: 'ground.park',
      at: { x: 360, y: 0, z: 240 },
      length: 720,
      variant: 0,
      scale: 0.75,
    },
  ])
  const lamps: Light[] = group.children.flatMap((o) => worldLights(o))
  camera.position.set(300, 1.65, 193)
  camera.lookAt(300 + 0.105 * span, 0.67, 204)
  stock.setLights({ time, viewport: [288, 180], lamps })
  renderer.render(scene, camera)
  const { triangles, calls } = renderer.info.render
  return { triangles, calls, data: '' }
}

// A second cost check against a park the builder actually places. Supply
// its unmodified survey for dayPlanner and set only the printed poses here.
function scriptedPark(scene: TopDownScene, stage: Stage, view: string) {
  let state = newGame(seedOf(1))
  while (state.act !== 'operations') {
    const next = advanceGame(state, scriptedInput(state, 'careful'))
    if (!next.ok) throw Error('Scripted build refused')
    state = next.state
  }
  const v = builderView(
    state,
    { tool: { tool: 'inspect' }, hover: null, drag: [], selected: null, showRegulation: false },
    [],
  )
  const opening = openingIso(v.opening, 1.6, { x: 360, z: 240 })
  const step = view === 'survey-wide' ? stepFor(273) : opening.step + (view === 'survey-far' ? 2 : 0)
  const h = halfHeight(step)
  const guests = walkers(
    v.route,
    24,
    time,
    v.stops.map((s) => s.cell),
  )
  const hall = v.entities.find((e) => e.key === 'building:visitorCenter')!
  const entities = v.entities.map((e) => {
    const p = v.pens.find((p) => p.animal === e.key)
    if (p) {
      const a = actor(p.species, p, h)
      return {
        ...e,
        at: { x: a.x, y: e.at.y, z: a.z },
        scale: e.scale * a.scale,
        facing: a.facing,
        variant: a.variant,
        clip: a.clip,
        clipTime: a.clipTime,
      }
    }
    if (control) return e
    const gate = v.pens.find((p) => e.key === 'pen:' + p.pen + ':gate')
    if (gate) return { ...e, variant: penPlaque(gate.species, (gate.pen % 99) + 1, gate.unseen && !v.demo) }
    if (e.asset === 'platform.deck') {
      let slot = 0
      for (const [i, g] of guests.entries()) {
        if (!g.clip || slot >= 4) continue
        const x = 24 * Math.floor(g.x / 24) + 12 + 24 * Math.sin(g.facing)
        const z = 24 * Math.floor(g.z / 24) + 12 + 24 * Math.cos(g.facing)
        if (Math.hypot(x - e.at.x, z - e.at.z) < 1)
          guests[i] = { ...g, ...deckPlace(e, slot++ as 0 | 1 | 2 | 3) }
      }
    }
    return e
  })
  const plan = {
    entities,
    guests,
    keepers: [...keepers(v.plaza, 24, time), ...entranceStaff(hall.at.x, 480)],
    pens: v.pens.map((p) => ({ ...p, animal: '' })),
    marks: [],
    opening: v.opening,
    meadow: v.meadow,
    commandCenters: v.commandCenters,
    arriving: true,
  }
  // Initialise the planner and flags before drawing the crowd. Drive
  // the actual zoom keys so the guests and camera share one zoom.
  scene.frame(0, plan)
  const steps = view === 'survey-wide' ? 4 : view === 'survey-far' ? 2 : 0
  for (let i = 0; i < steps; i++) window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Minus' }))
  scene.frame(time, plan)
  stage.render()
  const { calls, triangles } = stage.renderer.info.render
  return { calls, triangles, data: stage.renderer.domElement.toDataURL('image/jpeg', 0.95) }
}
