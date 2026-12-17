/**
 * Unit `park-screens`. What the builder and the console share in three.js: the park's entities
 * through the entity layer, the day light fitted to the site, the top-down camera with its pointer,
 * the plan's own marks (pen floors, fence lines by tier, the site's edge), the animals ambling in
 * their pens, flat cell marks (the ghost, the regulation, alarms) and labels pinned to the ground.
 */
import { BufferGeometry, Color, DirectionalLight, Float32BufferAttribute, Group, Line, LineBasicMaterial, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, Vector3, type Light } from 'three'
import type { SiteCell } from '../../contract/ids.ts'
import type { EntityView, PenPlan } from '../../contract/view.ts'
import { cellAt, cellCentreWorld } from '../../core/ids.ts'
import { FENCE_LOOK, PLAN_COLOUR } from '../../core/data/planLook.ts'
import { builderDay } from '../../gfx/lighting.ts'
import { siteRig } from '../../gfx/rigs/topDown.ts'
import { createEntityLayer } from '../render/entities.ts'
import type { ScreenHost } from '../screens.ts'
import { createBuilderPointer } from '../tech/builderPointer.ts'
import { roam } from './roam.ts'

export interface CellMark {
  readonly cell: SiteCell
  readonly colour: number | string
  readonly opacity: number
}

export interface MarkLine {
  readonly from: SiteCell
  readonly to: SiteCell
  readonly colour: number | string
}

/** A short text pinned over a point of the ground (world metres), such as a stop's number. */
export interface GroundLabel {
  readonly x: number
  readonly z: number
  readonly text: string
  /** Extra class names: `stop`, `pen`, `alarm`. */
  readonly kind: string
  /** A colour for the label's edge, such as the species'. */
  readonly colour?: string
}

export interface PlanFrame {
  readonly entities: readonly EntityView[]
  readonly pens: readonly PenPlan[]
  readonly marks: readonly CellMark[]
  readonly lines?: readonly MarkLine[]
  readonly labels?: readonly GroundLabel[]
}

export interface TopDownScene {
  /** Moves the camera for held keys, then shows the frame. */
  frame(seconds: number, frame: PlanFrame): void
  /** The site cell under the pointer, or null. */
  hover(): SiteCell | null
  /** Where a ground point is on the page in CSS pixels, or null when it is out of view. */
  toScreen(x: number, z: number): { x: number; y: number } | null
  /** Brings a ground point to the middle of the view, close in (the advisor's beat on an arrival). */
  focus(x: number, z: number): void
  dispose(): void
}

/** The day preset's sun direction (src/gfx/lighting.ts) and how far back it stands over the site. */
const SUN = new Vector3(28, 44, 23).normalize()

export function createTopDownScene(host: ScreenHost, site: { readonly width: number; readonly height: number; readonly cellWorldMetres: number }, onPick?: (cell: SiteCell) => void): TopDownScene {
  const { stage } = host
  const M = site.cellWorldMetres
  const W = site.width * M
  const D = site.height * M
  const root = new Group()
  stage.scene.add(root)
  const layer = createEntityLayer(root, { shareStill: true })

  // The stage's own sun and sky light would wash the preset out: the preset brings its own.
  const stageLights = stage.scene.children.filter((c): c is Light => (c as Light).isLight === true && c.visible)
  for (const light of stageLights) light.visible = false
  const lights = builderDay(stage.scene)
  // The preset is set for a 70 m habitat; stand its sun back so its shadows cover the whole site.
  const key = lights.lights[0] as DirectionalLight
  const reach = Math.hypot(W, D) / 2
  key.position.set(W / 2, 0, D / 2).addScaledVector(SUN, reach * 2)
  key.target.position.set(W / 2, 0, D / 2)
  key.target.updateMatrixWorld()
  Object.assign(key.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: reach * 0.5, far: reach * 3.5 })
  key.shadow.camera.updateProjectionMatrix()
  key.shadow.bias = -0.0006
  key.shadow.normalBias = 0.6
  // The day preset's fog is set for walking; from above it would hide the park.
  const fog = stage.scene.fog
  stage.scene.fog = null

  // From hundreds of metres up, the walking camera's 5 cm near plane leaves no depth precision for
  // tiles a centimetre apart; the plan's camera is never nearer than tens of metres.
  const clip = { near: stage.camera.near, far: stage.camera.far }
  stage.camera.near = 12
  stage.camera.far = 8000
  stage.camera.updateProjectionMatrix()

  const rig = siteRig(W, D)
  const pointer = createBuilderPointer({
    canvas: stage.renderer.domElement,
    camera: stage.camera,
    scene: root,
    grid: { origin: { x: 0, z: 0 }, cellSize: M },
    limits: rig.limits,
    view: rig.view,
    onPick: (h) => {
      const cell = cellAt(h.cell.i, h.cell.j)
      if (cell !== null) onPick?.(cell)
    },
  })

  const owned: { dispose(): void }[] = []
  const own = <T extends { dispose(): void }>(thing: T): T => {
    owned.push(thing)
    return thing
  }
  const flat = (w: number, d: number) => own(new PlaneGeometry(w, d).rotateX(-Math.PI / 2))
  const matte = (colour: string) => own(new MeshStandardMaterial({ color: colour, roughness: 1, metalness: 0 }))

  // Beyond the site: darker ground to the horizon, and a pale kerb along the site's edge.
  const surround = new Mesh(flat(W * 8, D * 8), matte(PLAN_COLOUR.surround))
  surround.position.set(W / 2, -0.3, D / 2)
  surround.receiveShadow = true
  root.add(surround)
  root.add(meadow(W, D, own))
  const kerb = matte(PLAN_COLOUR.siteEdge)
  const edge = 3
  for (const [x, z, w, d] of [
    [W / 2, -edge / 2, W + 2 * edge, edge],
    [W / 2, D + edge / 2, W + 2 * edge, edge],
    [-edge / 2, D / 2, edge, D],
    [W + edge / 2, D / 2, edge, D],
  ] as const) {
    const strip = new Mesh(flat(w, d), kerb)
    strip.position.set(x, 0.05, z)
    root.add(strip)
  }

  // Pens: a paddock floor and the fence drawn flat round it by tier, so a pen reads from any height.
  const penGroup = new Group()
  root.add(penGroup)
  const paddock = matte(PLAN_COLOUR.paddock)
  const fenceMaterials = new Map<string, MeshStandardMaterial>()
  const fenceMaterial = (colour: string) => {
    let m = fenceMaterials.get(colour)
    if (!m) fenceMaterials.set(colour, (m = matte(colour)))
    return m
  }
  const penGeometries: BufferGeometry[] = []
  let drawnPens = ''
  const ring = (x: number, z: number, span: number, width: number, y: number, colour: string) => {
    const material = fenceMaterial(colour)
    for (const [cx, cz, w, d] of [
      [x + span / 2, z + width / 2, span, width],
      [x + span / 2, z + span - width / 2, span, width],
      [x + width / 2, z + span / 2, width, span - 2 * width],
      [x + span - width / 2, z + span / 2, width, span - 2 * width],
    ] as const) {
      const geometry = new PlaneGeometry(w, d).rotateX(-Math.PI / 2)
      penGeometries.push(geometry)
      const mesh = new Mesh(geometry, material)
      mesh.position.set(cx, y, cz)
      mesh.receiveShadow = true
      penGroup.add(mesh)
    }
  }
  const drawPens = (pens: readonly PenPlan[]) => {
    const signature = JSON.stringify(pens.map((p) => [p.x, p.z, p.span, p.tier]))
    if (signature === drawnPens) return
    drawnPens = signature
    penGroup.clear()
    for (const g of penGeometries.splice(0)) g.dispose()
    for (const pen of pens) {
      const geometry = new PlaneGeometry(pen.span, pen.span).rotateX(-Math.PI / 2)
      penGeometries.push(geometry)
      const floor = new Mesh(geometry, paddock)
      floor.position.set(pen.x + pen.span / 2, 0.06, pen.z + pen.span / 2)
      floor.receiveShadow = true
      penGroup.add(floor)
      const look = FENCE_LOOK[pen.tier]
      ring(pen.x, pen.z, pen.span, look.width, 0.09, look.colour)
      if (look.inner) ring(pen.x + look.width, pen.z + look.width, pen.span - 2 * look.width, Math.max(0.8, look.width / 4), 0.1, look.inner)
    }
  }

  const markGroup = new Group()
  root.add(markGroup)
  const plane = flat(M * 0.9, M * 0.9)
  const materials = new Map<string, MeshBasicMaterial>()
  const material = (colour: number | string, opacity: number) => {
    const key = `${colour}:${opacity}`
    let m = materials.get(key)
    if (!m) {
      m = new MeshBasicMaterial({ color: new Color(colour), transparent: true, opacity, depthWrite: false })
      materials.set(key, m)
    }
    return m
  }
  let drawnMarks = ''
  const drawMarks = (marks: readonly CellMark[], lines: readonly MarkLine[]) => {
    const signature = JSON.stringify([marks, lines])
    if (signature === drawnMarks) return
    drawnMarks = signature
    for (const child of [...markGroup.children]) {
      child.removeFromParent()
      if (child instanceof Line) {
        child.geometry.dispose()
        ;(child.material as LineBasicMaterial).dispose()
      }
    }
    for (const mark of marks) {
      const mesh = new Mesh(plane, material(mark.colour, mark.opacity))
      const c = cellCentreWorld(mark.cell, M)
      mesh.position.set(c.x, 0.4, c.z)
      mesh.renderOrder = 2
      markGroup.add(mesh)
    }
    for (const line of lines) {
      const a = cellCentreWorld(line.from, M)
      const b = cellCentreWorld(line.to, M)
      const geometry = new BufferGeometry().setFromPoints([new Vector3(a.x, 2, a.z), new Vector3(b.x, 2, b.z)])
      markGroup.add(new Line(geometry, new LineBasicMaterial({ color: new Color(line.colour) })))
    }
  }

  const labelLayer = document.createElement('div')
  labelLayer.className = 'dp-labels'
  host.overlay.prepend(labelLayer)
  const labelEls: HTMLDivElement[] = []
  const point = new Vector3()
  const toScreen = (x: number, z: number) => {
    point.set(x, 0, z).project(stage.camera)
    if (point.z >= 1 || Math.abs(point.x) > 1 || Math.abs(point.y) > 1) return null
    const rect = stage.renderer.domElement.getBoundingClientRect()
    return { x: rect.left + ((point.x + 1) / 2) * rect.width, y: rect.top + ((1 - point.y) / 2) * rect.height }
  }
  const drawLabels = (labels: readonly GroundLabel[]) => {
    while (labelEls.length < labels.length) {
      const el = document.createElement('div')
      labelLayer.append(el)
      labelEls.push(el)
    }
    const shown: { el: HTMLDivElement; x: number; y: number; w: number; h: number }[] = []
    labelEls.forEach((el, i) => {
      const label = labels[i]
      const at = label ? toScreen(label.x, label.z) : null
      el.hidden = !label || !at
      if (!label || !at) return
      const className = `dp-label ${label.kind}`
      if (el.className !== className) el.className = className
      if (el.textContent !== label.text) el.textContent = label.text
      const colour = label.colour ?? ''
      if (el.style.borderColor !== colour) el.style.borderColor = colour
      shown.push({ el, x: at.x, y: at.y, w: el.offsetWidth, h: el.offsetHeight })
    })
    // Labels of neighbouring cells would sit on one another: from the top down, push each below any it meets.
    shown.sort((a, b) => a.y - b.y)
    const placed: typeof shown = []
    for (const label of shown) {
      for (let tries = 0; tries < 8; tries++) {
        const hit = placed.find((p) => Math.abs(p.x - label.x) < (p.w + label.w) / 2 + 2 && Math.abs(p.y - label.y) < (p.h + label.h) / 2 + 1)
        if (!hit) break
        label.y = hit.y + (hit.h + label.h) / 2 + 1
      }
      placed.push(label)
      label.el.style.transform = `translate(${label.x}px, ${label.y}px) translate(-50%, -50%)`
    }
  }

  /** The pens' animals walk their pens; a stunned one lies where it is. */
  let time = 0
  const amble = (entities: readonly EntityView[], pens: readonly PenPlan[]): readonly EntityView[] => {
    const byKey = new Map(pens.map((p) => [p.animal, p]))
    // The plan draws its own meadow (meadow() below) where the walking world's tile would be.
    return entities.filter((e) => e.asset !== 'ground.park').map((e) => {
      const pen = byKey.get(e.key)
      if (!pen || e.clip === 'stunned') return e
      const pose = roam(pen, time)
      return { ...e, at: { x: pose.x, y: e.at.y, z: pose.z }, facing: pose.facing, clip: pose.clip, clipTime: time }
    })
  }

  return {
    frame(seconds, { entities, pens, marks, lines = [], labels = [] }) {
      time += seconds
      pointer.frame(seconds)
      lights.update(time)
      layer.sync(amble(entities, pens))
      drawPens(pens)
      drawMarks(marks, lines)
      drawLabels(labels)
    },
    hover() {
      const h = pointer.hover()
      return h ? cellAt(h.cell.i, h.cell.j) : null
    },
    toScreen,
    focus(x, z) {
      pointer.focus({ x, z })
    },
    dispose() {
      labelLayer.remove()
      pointer.dispose()
      layer.dispose()
      lights.dispose()
      for (const light of stageLights) light.visible = true
      Object.assign(stage.camera, clip)
      stage.camera.updateProjectionMatrix()
      if (stage.scene.fog === null) stage.scene.fog = fog
      root.removeFromParent()
      for (const g of penGeometries) g.dispose()
      for (const thing of owned) thing.dispose()
      for (const m of materials.values()) m.dispose()
    },
  }
}

/** Smooth value noise in [0, 1] over the plane, for the meadow's mottling. */
function mottle(x: number, z: number): number {
  const hash = (i: number, j: number) => {
    let h = Math.imul(i * 374761393 + j * 668265263, 1274126177)
    h ^= h >>> 13
    return ((Math.imul(h, 1274126177) >>> 0) % 1000) / 1000
  }
  const octave = (scale: number) => {
    const fx = x / scale
    const fz = z / scale
    const i = Math.floor(fx)
    const j = Math.floor(fz)
    const u = (fx - i) ** 2 * (3 - 2 * (fx - i))
    const v = (fz - j) ** 2 * (3 - 2 * (fz - j))
    const a = hash(i, j) + (hash(i + 1, j) - hash(i, j)) * u
    const b = hash(i, j + 1) + (hash(i + 1, j + 1) - hash(i, j + 1)) * u
    return a + (b - a) * v
  }
  return octave(90) * 0.6 + octave(31) * 0.3 + octave(11) * 0.1
}

/** The site's meadow in fern green, mottled lighter and darker, over the whole site. */
function meadow(W: number, D: number, own: <T extends { dispose(): void }>(thing: T) => T): Mesh {
  const geometry = own(new PlaneGeometry(W, D, Math.round(W / 6), Math.round(D / 6)).rotateX(-Math.PI / 2))
  const position = geometry.getAttribute('position')
  const light = new Color(PLAN_COLOUR.meadowLight)
  const dark = new Color(PLAN_COLOUR.meadowDark)
  const base = new Color(PLAN_COLOUR.meadow)
  const colour = new Color()
  const colours: number[] = []
  for (let i = 0; i < position.count; i++) {
    const n = mottle(position.getX(i) + W / 2, position.getZ(i) + D / 2)
    colour.copy(base).lerp(n > 0.5 ? light : dark, Math.min(1, Math.abs(n - 0.5) * 3))
    colours.push(colour.r, colour.g, colour.b)
  }
  geometry.setAttribute('color', new Float32BufferAttribute(colours, 3))
  const mesh = new Mesh(geometry, own(new MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 })))
  mesh.position.set(W / 2, 0, D / 2)
  mesh.receiveShadow = true
  return mesh
}
