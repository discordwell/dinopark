/**
 * Unit `park-screens`. What the builder and the console share in three.js: the park's entities
 * through the entity layer, the day light, the top-down camera with its pointer, and flat cell
 * marks (the ghost, the regulation, alarms) drawn over the ground.
 */
import { BufferGeometry, Group, Line, LineBasicMaterial, Mesh, MeshBasicMaterial, PlaneGeometry, Vector3 } from 'three'
import type { SiteCell } from '../../contract/ids.ts'
import type { EntityView } from '../../contract/view.ts'
import { TOP_DOWN } from '../../core/data/look.ts'
import { cellAt, cellCentreWorld } from '../../core/ids.ts'
import { builderDay } from '../../gfx/lighting.ts'
import { siteRig } from '../../gfx/rigs/topDown.ts'
import { createEntityLayer } from '../render/entities.ts'
import type { ScreenHost } from '../screens.ts'
import { createBuilderPointer } from '../tech/builderPointer.ts'

export interface CellMark {
  readonly cell: SiteCell
  readonly colour: number
  readonly opacity: number
}

export interface MarkLine {
  readonly from: SiteCell
  readonly to: SiteCell
  readonly colour: number
}

/** A short text pinned over a cell, such as a stop's number. */
export interface CellLabel {
  readonly cell: SiteCell
  readonly text: string
}

export interface TopDownScene {
  /** Moves the camera for held keys, then shows `entities`, `marks`, `lines` and `labels`. */
  frame(seconds: number, entities: readonly EntityView[], marks: readonly CellMark[], lines?: readonly MarkLine[], labels?: readonly CellLabel[]): void
  /** The site cell under the pointer, or null. */
  hover(): SiteCell | null
  dispose(): void
}

export function createTopDownScene(host: ScreenHost, site: { readonly width: number; readonly height: number; readonly cellWorldMetres: number }, onPick?: (cell: SiteCell) => void): TopDownScene {
  const { stage } = host
  const M = site.cellWorldMetres
  const root = new Group()
  stage.scene.add(root)
  const layer = createEntityLayer(root, { shareStill: true })
  const lights = builderDay(stage.scene)
  // The day preset's fog is set for walking; from above it would hide the park.
  const fog = stage.scene.fog
  stage.scene.fog = null
  const rig = siteRig(site.width * M, site.height * M)
  stage.lightArea(Math.max(site.width, site.height) * M * 0.6)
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

  const markGroup = new Group()
  root.add(markGroup)
  const plane = new PlaneGeometry(M * 0.9, M * 0.9).rotateX(-Math.PI / 2)
  const materials = new Map<string, MeshBasicMaterial>()
  const material = (colour: number, opacity: number) => {
    const key = `${colour}:${opacity}`
    let m = materials.get(key)
    if (!m) {
      m = new MeshBasicMaterial({ color: colour, transparent: true, opacity, depthWrite: false })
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
      mesh.position.set(c.x, 0.3, c.z)
      mesh.renderOrder = 2
      markGroup.add(mesh)
    }
    for (const line of lines) {
      const a = cellCentreWorld(line.from, M)
      const b = cellCentreWorld(line.to, M)
      const geometry = new BufferGeometry().setFromPoints([new Vector3(a.x, 2, a.z), new Vector3(b.x, 2, b.z)])
      markGroup.add(new Line(geometry, new LineBasicMaterial({ color: line.colour })))
    }
  }

  const labelLayer = document.createElement('div')
  labelLayer.style.cssText = 'position:absolute;inset:0;pointer-events:none;overflow:hidden'
  host.overlay.prepend(labelLayer)
  const labelEls: HTMLDivElement[] = []
  const point = new Vector3()
  const drawLabels = (labels: readonly CellLabel[]) => {
    while (labelEls.length < labels.length) {
      const el = document.createElement('div')
      el.className = 'dp-label'
      labelLayer.append(el)
      labelEls.push(el)
    }
    const rect = stage.renderer.domElement.getBoundingClientRect()
    labelEls.forEach((el, i) => {
      const label = labels[i]
      if (!label) {
        el.style.display = 'none'
        return
      }
      const c = cellCentreWorld(label.cell, M)
      point.set(c.x, 0, c.z).project(stage.camera)
      const visible = point.z < 1 && Math.abs(point.x) <= 1 && Math.abs(point.y) <= 1
      el.style.display = visible ? 'block' : 'none'
      el.style.left = `${rect.left + ((point.x + 1) / 2) * rect.width}px`
      el.style.top = `${rect.top + ((1 - point.y) / 2) * rect.height}px`
      if (el.textContent !== label.text) el.textContent = label.text
    })
  }

  return {
    frame(seconds, entities, marks, lines = [], labels = []) {
      pointer.frame(seconds)
      layer.sync(entities)
      drawMarks(marks, lines)
      drawLabels(labels)
    },
    hover() {
      const h = pointer.hover()
      return h ? cellAt(h.cell.i, h.cell.j) : null
    },
    dispose() {
      labelLayer.remove()
      pointer.dispose()
      layer.dispose()
      lights.dispose()
      if (stage.scene.fog === null) stage.scene.fog = fog
      root.removeFromParent()
      plane.dispose()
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
.dp-top{top:8px;left:50%;transform:translateX(-50%);max-width:calc(100vw - 500px);display:flex;gap:6px 12px;align-items:center;justify-content:center;flex-wrap:wrap}
.dp-left{top:8px;left:8px;width:230px;max-height:calc(100vh - 64px)}
.dp-right{top:8px;right:8px;width:270px;max-height:calc(100vh - 64px)}
.dp-bottom{bottom:52px;left:50%;transform:translateX(-50%);max-width:min(60vw,520px)}
.dp-panel .dp-fold{display:block;width:100%;margin:0 0 4px;padding:2px 6px;background:none;border:none;border-bottom:1px solid #50615b;color:#9aa9a3;font-size:12px;text-align:right}
.dp-left .dp-fold{text-align:right}.dp-right .dp-fold{text-align:left}
.dp-panel.dp-folded{width:auto;padding:4px 6px;overflow:hidden}
.dp-folded>div{display:none}
.dp-folded .dp-fold{border:none;margin:0;color:#ffd23f}
@media (max-width:1100px),(max-height:620px){
  .dp-panel{font-size:12px;padding:6px 8px;background:rgba(18,26,24,.8)}
  .dp-left{width:200px}.dp-right{width:236px}
  .dp-top{max-width:calc(100vw - 460px)}
}
.dp-left button,.dp-right button{display:block;width:100%}
.dp-bar{height:6px;background:#2d3b37;border-radius:3px;overflow:hidden;width:160px}
.dp-bar>div{height:100%;background:#ffd23f}
.dp-label{position:absolute;transform:translate(-50%,-50%);background:#ffd23f;color:#14201c;font:bold 12px system-ui,sans-serif;padding:1px 5px;border-radius:9px;white-space:nowrap}
`

/** Adds a panel to the overlay; `html` is set only when it changes, so buttons survive redraws. */
export function createPanel(overlay: HTMLElement, className: string, onAction: (action: string, data: DOMStringMap, el: HTMLElement) => void) {
  const el = document.createElement('div')
  el.className = `dp-panel ${className}`
  overlay.append(el)
  // The side panels fold to a tab, so the park is not hidden behind them (folded at first on a small screen).
  const side = className === 'dp-left' ? 'left' : className === 'dp-right' ? 'right' : null
  const body = side ? document.createElement('div') : el
  if (side) {
    const fold = document.createElement('button')
    fold.className = 'dp-fold'
    fold.type = 'button'
    const label = () => {
      const folded = el.classList.contains('dp-folded')
      fold.textContent = folded ? (side === 'left' ? 'Build ›' : '‹ Ratings') : side === 'left' ? '‹ Hide' : 'Hide ›'
      fold.title = folded ? 'Show this panel' : 'Fold this panel away to see the park'
    }
    fold.addEventListener('click', (e) => {
      e.stopPropagation()
      el.classList.toggle('dp-folded')
      label()
    })
    if (innerWidth < TOP_DOWN.foldPanelsBelow.width || innerHeight < TOP_DOWN.foldPanelsBelow.height) el.classList.add('dp-folded')
    label()
    el.append(fold, body)
  }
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
      body.innerHTML = next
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
