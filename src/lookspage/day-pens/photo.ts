import * as T from 'three'
import { type AssetName } from '../../contract/asset-names.ts'
import type { EntityView, GuestView, PenPlan } from '../../contract/view.ts'
import {
  penDisplay,
  exhibitPieces,
  leftPieces,
  lookStock,
  walkPieces,
  tile,
} from '../../assets/looks/brochure/index.ts'
import { SPECIES } from '../../core/data/species.ts'
import { penId } from '../../core/ids.ts'
import { roam } from '../../game/builder/roam.ts'
import { createTopDownScene } from '../../game/builder/topDownScene.ts'
import { createStage, type Stage } from '../../gfx/stage.ts'
import { applyIso, createIsoCamera, stepFor } from '../../gfx/rigs/iso.ts'
import { residents, type Resident } from '../exhibits/views.ts'
import { expose as emptyPen } from '../exhibits/photo.ts'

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
function actor(species: Resident, pen: PenPlan, h: number) {
  const asset = species === 'compy' ? 'animal.compy' : SPECIES[species].asset
  const pose = roam(pen, time)
  const display = penDisplay(species, pen, pose, h)
  return { asset, ...pose, ...display, clipTime: pose.clip === 'walk' ? time * display.walkRate : time }
}

export function expose(view: string) {
  if (view.startsWith('night-')) {
    emptyPen(view)
    return { ...window.exhibitCount, data: '' }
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
  const entities: EntityView[] = [],
    guests: GuestView[] = []
  const near = view.endsWith('-near')
  const h = near ? 22 : view === 'park-far' ? 175 : view === 'widest' ? 273 : view.endsWith('-open') ? 80 : 12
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
    put(a.asset, a.x, a.z, { clip: a.clip, clipTime: a.clipTime, scale: a.scale, facing: a.facing })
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
          put('gate.pen', x + dx, z + dz, { variant: id + 1, facing, clip: 'closed' })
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
      put('ground.path', a, z, { variant: 10 }, 0.04)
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
  const species = residents.find((s) => view.startsWith(s + '-'))
  if (species) {
    const { span, a } = pen(species, [6, 0, 2, 3, 1, 4, 5, 7][residents.indexOf(species)]!, 288, 192)
    const focus = near ? 0.64 : 0
    target.x = 288 + span / 2 + (a.x - 288 - span / 2) * focus
    target.z = 192 + span / 2 + (a.z - 192 - span / 2) * focus
    walk(192, 180, 13)
    walk(192, 204 + span, 13)
  } else if (view === 'plaque' || view === 'unseen' || view === 'deck') {
    pen('dilophosaurus', 1, 288, 192)
    walk(192, 180, 12)
    target.x = 300
    target.z = 192
    if (view === 'deck') {
      put('platform.deck', 324, 185, { scale: 1.72 })
      target.x = 324
      target.z = 185
    }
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
    put('platform.deck', 348, 222, { facing: Math.PI, scale: 1.72 })
    put('building.visitor-center', 264, 456, { key: 'building:visitorCenter' })
    put('building.lab', 360, 456)
    put('building.bunker', 540, 228, { clip: 'closed' })
    put('station.security', 156, 228)
    target.x = 360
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
  const data = stage.renderer.domElement.toDataURL('image/jpeg', 0.95)
  return { calls, triangles, data, ...(near ? measure(stage) : {}) }
}
