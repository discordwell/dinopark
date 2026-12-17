/**
 * Unit `park-screens`. What the builder and the console share in three.js: the park's entities
 * through the entity layer, the day light fitted to the site, the top-down camera with its pointer,
 * the plan's own marks (pen floors, fence lines by tier, the site's edge), the animals ambling in
 * their pens, flat cell marks (the ghost, the regulation, alarms) and labels pinned to the ground.
 */
import { BufferGeometry, Color, DirectionalLight, Group, Line, LineBasicMaterial, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, Vector3, type Light } from 'three'
import type { SiteCell } from '../../contract/ids.ts'
import type { EntityView, PenPlan } from '../../contract/view.ts'
import { cellAt, cellCentreWorld } from '../../core/ids.ts'
import { FENCE_LOOK, PLAN_COLOUR } from '../../core/view/planLook.ts'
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
    labelEls.forEach((el, i) => {
      const label = labels[i]
      const at = label ? toScreen(label.x, label.z) : null
      el.hidden = !label || !at
      if (!label || !at) return
      el.style.transform = `translate(${at.x}px, ${at.y}px) translate(-50%, -50%)`
      const className = `dp-label ${label.kind}`
      if (el.className !== className) el.className = className
      if (el.textContent !== label.text) el.textContent = label.text
      const colour = label.colour ?? ''
      if (el.style.borderColor !== colour) el.style.borderColor = colour
    })
  }

  /** The pens' animals walk their pens; a stunned one lies where it is. */
  let time = 0
  const amble = (entities: readonly EntityView[], pens: readonly PenPlan[]): readonly EntityView[] => {
    const byKey = new Map(pens.map((p) => [p.animal, p]))
    return entities.map((e) => {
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
    dispose() {
      labelLayer.remove()
      pointer.dispose()
      layer.dispose()
      lights.dispose()
      for (const light of stageLights) light.visible = true
      if (stage.scene.fog === null) stage.scene.fog = fog
      root.removeFromParent()
      for (const g of penGeometries) g.dispose()
      for (const thing of owned) thing.dispose()
      for (const m of materials.values()) m.dispose()
    },
  }
}

/** Escapes text for innerHTML. */
export const esc = (text: string): string =>
  text.replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch] ?? ch)

/** Money in millions as the panels print it. */
export const money = (m: number): string => `$${m.toFixed(1)}M`

/** One shared stylesheet for the builder's and the console's plain panels. */
export const PANEL_CSS = `
.dp-panel{position:absolute;pointer-events:auto;background:rgba(18,26,24,.86);color:#e8efe9;font:13px/1.35 system-ui,sans-serif;padding:8px 10px;border-radius:4px;overflow:auto;box-sizing:border-box}
.dp-panel h3{margin:4px 0;font-size:13px;color:#ffd23f}
.dp-panel button{font:inherit;margin:2px 0;padding:3px 6px;background:#2d3b37;color:#e8efe9;border:1px solid #50615b;border-radius:3px;cursor:pointer;text-align:left}
.dp-panel button:disabled{opacity:.4;cursor:default}
.dp-panel button.on{background:#ffd23f;color:#14201c}
.dp-panel button.poor{color:#f19a8b}
.dp-panel .warn{color:#ffb070}
.dp-panel .bad{color:#ff8a7a}
.dp-panel .ok{color:#9be29b}
.dp-panel .dim{color:#9aa9a3}
.dp-panel table{border-collapse:collapse;width:100%}
.dp-panel td{padding:1px 4px;vertical-align:top}
.dp-panel td.n{text-align:right;white-space:nowrap}
.dp-top{top:8px;left:270px;right:320px;display:flex;gap:6px 12px;align-items:center;justify-content:center;flex-wrap:wrap}
.dp-left{top:8px;left:8px;width:250px;max-height:calc(100vh - 56px)}
.dp-right{top:8px;right:8px;width:300px;max-height:calc(100vh - 56px)}
.dp-bottom{bottom:48px;left:50%;transform:translateX(-50%);max-width:60vw}
.dp-left button,.dp-right button{display:block;width:100%}
.dp-bar{height:6px;background:#2d3b37;border-radius:3px;overflow:hidden;width:160px}
.dp-bar>div{height:100%;background:#ffd23f}
.dp-labels{position:absolute;inset:0;pointer-events:none;overflow:hidden}
.dp-label{position:absolute;left:0;top:0;background:#ffd23f;color:#14201c;font:bold 12px system-ui,sans-serif;padding:1px 5px;border-radius:9px;white-space:nowrap;border:2px solid transparent}
`

/** Adds a panel to the overlay; `html` is set only when it changes, so buttons survive redraws. */
export function createPanel(overlay: HTMLElement, className: string, onAction: (action: string, data: DOMStringMap, el: HTMLElement) => void) {
  const el = document.createElement('div')
  el.className = `dp-panel ${className}`
  overlay.append(el)
  el.addEventListener('click', (e) => {
    const target = (e.target as HTMLElement).closest<HTMLElement>('[data-action]')
    if (target && el.contains(target) && !(target instanceof HTMLSelectElement)) onAction(target.dataset.action ?? '', target.dataset, target)
  })
  el.addEventListener('change', (e) => {
    const target = e.target as HTMLElement
    if (target instanceof HTMLSelectElement && target.dataset.action) onAction(target.dataset.action, { ...target.dataset, value: target.value }, target)
  })
  let html = ''
  return {
    el,
    set(next: string) {
      if (next === html) return
      html = next
      el.innerHTML = next
    },
    dispose: () => el.remove(),
  }
}

/** Takes the overlay's pointer events off the canvas while a screen is up; panels take them back. */
export function mountOverlay(overlay: HTMLElement) {
  const style = document.createElement('style')
  style.textContent = PANEL_CSS
  overlay.append(style)
  const before = overlay.style.pointerEvents
  overlay.style.pointerEvents = 'none'
  return () => {
    style.remove()
    overlay.style.pointerEvents = before
  }
}
