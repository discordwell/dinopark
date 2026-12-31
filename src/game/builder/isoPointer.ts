/**
 * Unit `park-screens`. The isometric view's pointer (R38): drag the ground to pan, pan by resting at the
 * window's edges and with the arrows or WASD, the wheel and a pinch zoom in steps toward the pointer,
 * and a highlight on the cell under the pointer. The angle never changes.
 */
import { Mesh, MeshBasicMaterial, PlaneGeometry, type Object3D, type OrthographicCamera } from 'three'
import { PLAN_LOOK } from '../../core/data/planLook.ts'
import { canvasBox } from '../../gfx/canvasBox.ts'
import { cellCenter, cellOf, type Cell, type SquareGrid } from '../../core/geom/grid.ts'
import { add, scale, sub, type Bounds, type Vec2 } from '../../core/geom/vec2.ts'
import { applyIso, clampIso, halfHeight, isoGroundAt, SCREEN_RIGHT, SCREEN_UP, zoomAbout, type IsoView } from '../../gfx/rigs/iso.ts'

export interface Hover {
  readonly point: Vec2
  readonly cell: Cell
}

export interface IsoPointer {
  /** Pans for held keys and, unless `atEdges` is false, for a mouse that rests at the window's edges over `seconds`, then places the camera and the highlight. */
  frame(seconds: number, atEdges?: boolean): void
  view(): IsoView
  /** The step he can zoom in to, till told otherwise: on an animal's evening by lamplight three presses of the wheel had left him one leg of it (day-6, D297). */
  nearest(step: number): void
  /** How often he has slid the view himself: by pulling the ground, with a key, at the window's edge. */
  slid(): number
  /** The same with every step he has zoomed. */
  moves(): number
  hover(): Hover | null
  /** Looks at `target`, zoomed in to `step` or closer. */
  focus(target: Vec2, step: number): void
  /** Shows exactly `view` (kept on the site). */
  show(view: IsoView): void
  /**
   * Whether the cell under the pointer is lit. Only while it says something: with nothing in hand a lit
   * cell on open grass was "an unexplained see-through yellow diamond" (round seven's judge).
   */
  light(on: boolean): void
  dispose(): void
}

export interface IsoPointerOptions {
  canvas: HTMLCanvasElement
  camera: OrthographicCamera
  scene: Object3D
  grid: SquareGrid
  bounds: Bounds
  view: IsoView
  onPick?: (hover: Hover) => void
  /** Whether a press now draws (the walk tool in hand) instead of panning the view. */
  draws?: () => boolean
  /** The cells a drawing press has crossed, in order, while it moves; `done` when it is let go. */
  onDraw?: (cells: readonly Cell[], done: boolean) => void
}

/** A press that moves less than this many CSS pixels is a click, not a drag. */
const CLICK_SLOP = 6
/** Wheel pixels per zoom step: one notch of a mouse wheel is about 100. */
const WHEEL_STEP = 90
const PAN_KEYS: Record<string, readonly [number, number]> = {
  KeyW: [0, 1],
  ArrowUp: [0, 1],
  KeyS: [0, -1],
  ArrowDown: [0, -1],
  KeyA: [-1, 0],
  ArrowLeft: [-1, 0],
  KeyD: [1, 0],
  ArrowRight: [1, 0],
}

/**
 * How far the pan keys and the window's edges move the view's target over one frame of `seconds`:
 * `across` and `up` are the summed key directions. The frame's time is capped, so a slow frame never
 * throws the view; a held key moves it the same distance each frame, steadily.
 */
export function panBy(across: number, up: number, seconds: number, step: number): Vec2 {
  if (!across && !up) return { x: 0, z: 0 }
  const length = Math.hypot(across, up)
  const metres = PLAN_LOOK.edgePanRate * 2 * halfHeight(step) * Math.min(seconds, PLAN_LOOK.panStepSeconds)
  // Screen up is away from the camera along the ground, foreshortened: the same pixels need more metres.
  return add(scale(SCREEN_RIGHT, (across / length) * metres), scale(SCREEN_UP, ((up / length) * metres) / Math.sin((PLAN_LOOK.iso.pitchDegrees * Math.PI) / 180)))
}

/**
 * The cells a drawing press crosses: `line` and then the cells from its last to `to`, a step at a time
 * along one side then the other, as a road is laid; a cell already on the line takes the line back to it.
 */
export function drawTo(line: readonly Cell[], to: Cell): Cell[] {
  const out = [...line]
  const at = (c: Cell) => out.findIndex((d) => d.i === c.i && d.j === c.j)
  const first = out[out.length - 1]
  if (!first) return [to]
  let last: Cell = first
  while (last.i !== to.i || last.j !== to.j) {
    const next: Cell = last.i !== to.i ? { i: last.i + Math.sign(to.i - last.i), j: last.j } : { i: last.i, j: last.j + Math.sign(to.j - last.j) }
    const back = at(next)
    if (back >= 0) out.length = back + 1
    else out.push(next)
    last = next
  }
  return out
}

export function createIsoPointer({ canvas, camera, scene, grid, bounds, view: initial, onPick, draws, onDraw }: IsoPointerOptions): IsoPointer {
  let view = clampIso(initial, bounds)
  let pointer: { x: number; y: number } | null = null
  /** The mouse anywhere in the window, for panning at its edges. */
  let mouse: { x: number; y: number } | null = null
  /** Seconds it has rested at an edge, on the map: on its way to a sign in a corner of the bar it moved the map from under his next click (2026-12-29). */
  let rested = 0
  /** `on`: what lay under the pointer as it went down. */
  let press: { id: number; x: number; y: number; grab: Vec2 | null; dragging: boolean; line: Cell[] | null; readonly on: Hover | null } | null = null
  const fingers = new Map<number, { x: number; y: number }>()
  let pinch: { gap: number } | null = null
  let wheel = 0
  let hovered: Hover | null = null
  let lit = false
  const held = new Set<string>()
  /** Pan keys pressed since the last frame: a tap let go before a frame still moves the view one frame. */
  const tapped = new Set<string>()

  const highlight = new Mesh(
    new PlaneGeometry(grid.cellSize * 0.94, grid.cellSize * 0.94).rotateX(-Math.PI / 2),
    new MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.5, depthWrite: false }),
  )
  highlight.visible = false
  highlight.renderOrder = 3
  scene.add(highlight)

  const rect = () => canvasBox(canvas)
  const place = () => {
    const r = rect()
    applyIso(camera, view, r.width / Math.max(1, r.height))
  }
  const groundAt = (p: { x: number; y: number }) => {
    const r = rect()
    return isoGroundAt(camera, r.width, r.height, p.x - r.left, p.y - r.top)
  }
  const show = (next: IsoView) => {
    view = clampIso(next, bounds)
    place()
  }
  const updateHover = () => {
    const point = pointer && groundAt(pointer)
    const { min, max } = bounds
    const inPark = point && point.x >= min.x && point.x < max.x && point.z >= min.z && point.z < max.z
    hovered = inPark ? { point, cell: cellOf(grid, point) } : null
    highlight.visible = lit && hovered !== null
    if (hovered) {
      const c = cellCenter(grid, hovered.cell)
      highlight.position.set(c.x, 0.5, c.z)
    }
  }
  let nearest = 0
  /** Moves the view by so many steps about the ground under a page point. */
  let zoomed = 0
  const zoomAt = (wants: number, at: { x: number; y: number }) => {
    // Out as he likes, and in no nearer than there is something to see.
    const by = wants < 0 ? Math.min(0, Math.max(wants, nearest - view.step)) : wants
    if (by === 0) return
    const about = groundAt(at) ?? view.target
    zoomed++
    show(zoomAbout(view, by, about, bounds))
  }

  const onDown = (e: PointerEvent) => {
    if (e.button !== 0) return
    canvas.setPointerCapture(e.pointerId)
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (fingers.size === 2) {
      // A second finger turns the press into a pinch: no click, no drag.
      const [a, b] = [...fingers.values()] as [{ x: number; y: number }, { x: number; y: number }]
      pinch = { gap: Math.hypot(a.x - b.x, a.y - b.y) }
      press = null
      return
    }
    // A finger has no hover: where it lands is where the pointer is.
    pointer = { x: e.clientX, y: e.clientY }
    const grab = groundAt(pointer)
    const inPark = grab && grab.x >= bounds.min.x && grab.x < bounds.max.x && grab.z >= bounds.min.z && grab.z < bounds.max.z
    press = { id: e.pointerId, x: e.clientX, y: e.clientY, grab, dragging: false, line: inPark && draws?.() ? [cellOf(grid, grab)] : null, on: inPark ? { point: grab, cell: cellOf(grid, grab) } : null }
  }
  const onMove = (e: PointerEvent) => {
    if (fingers.has(e.pointerId)) fingers.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (pinch && fingers.size >= 2) {
      const [a, b] = [...fingers.values()] as [{ x: number; y: number }, { x: number; y: number }]
      const gap = Math.hypot(a.x - b.x, a.y - b.y)
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
      if (gap > pinch.gap * PLAN_LOOK.pinchStep) {
        zoomAt(-1, mid)
        pinch = { gap }
      } else if (gap < pinch.gap / PLAN_LOOK.pinchStep) {
        zoomAt(1, mid)
        pinch = { gap }
      }
      return
    }
    pointer = { x: e.clientX, y: e.clientY }
    if (press && press.id === e.pointerId && !press.dragging) press.dragging = Math.hypot(e.clientX - press.x, e.clientY - press.y) >= CLICK_SLOP
    updateHover()
    if (press?.dragging && press.line) {
      // Drawing: the line follows the pointer cell by cell, and the view stays put.
      if (hovered) press.line = drawTo(press.line, hovered.cell)
      onDraw?.(press.line, false)
      return
    }
    if (press?.dragging && press.grab) {
      // Keep the grabbed ground point under the pointer.
      const under = groundAt(pointer)
      if (under) { slid++; show({ ...view, target: add(view.target, sub(press.grab, under)) }) }
    }
    updateHover()
  }
  const onUp = (e: PointerEvent) => {
    fingers.delete(e.pointerId)
    if (fingers.size < 2) pinch = null
    if (e.button !== 0 || !press || press.id !== e.pointerId) return
    const click = !press.dragging
    const { line, on } = press
    press = null
    updateHover()
    if (!click && line) onDraw?.(line, true)
    // It is for what lay under the pointer as the button went down (D263): whoever asks where the pointer is while it is dealt with hears of that place.
    if (click && on) { hovered = on; onPick?.(on); updateHover() }
  }
  /** The browser took the press over (a system gesture): it is no click. */
  const onCancel = (e: PointerEvent) => {
    fingers.delete(e.pointerId)
    pinch = null
    press = null
  }
  const onLeave = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return
    pointer = null
    updateHover()
  }
  const onWheel = (e: WheelEvent) => {
    e.preventDefault()
    const pixels = e.deltaMode === WheelEvent.DOM_DELTA_LINE ? e.deltaY * 33 : e.deltaY
    // Steps, not a glide: a notch is a step; a trackpad's small deltas add up to one.
    wheel += pixels
    const steps = Math.trunc(wheel / WHEEL_STEP)
    if (steps === 0) return
    wheel = 0
    // In toward the pointer, out about the middle of the window: out about the pointer threw the park off the
    // screen (stranger N's finding 6).
    const r = rect()
    zoomAt(steps, steps < 0 ? { x: e.clientX, y: e.clientY } : { x: r.left + r.width / 2, y: r.top + r.height / 2 })
    updateHover()
  }
  const onMouse = (e: PointerEvent) => {
    if (e.pointerType === 'mouse') mouse = { x: e.clientX, y: e.clientY }
  }
  const onMouseOut = (e: MouseEvent) => {
    if (e.relatedTarget === null) mouse = null
  }
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return
    if (e.code in PAN_KEYS) {
      held.add(e.code)
      if (!e.repeat) tapped.add(e.code)
    }
    if (e.repeat) return
    const middle = () => {
      const r = rect()
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 }
    }
    if (e.code === 'Equal' || e.code === 'NumpadAdd') zoomAt(-1, middle())
    if (e.code === 'Minus' || e.code === 'NumpadSubtract') zoomAt(1, middle())
  }
  const onKeyUp = (e: KeyboardEvent) => held.delete(e.code)
  const onBlur = () => {
    held.clear()
    tapped.clear()
    mouse = null
  }
  canvas.addEventListener('pointerdown', onDown)
  canvas.addEventListener('pointermove', onMove)
  canvas.addEventListener('pointerup', onUp)
  canvas.addEventListener('pointercancel', onCancel)
  canvas.addEventListener('pointerleave', onLeave)
  canvas.addEventListener('wheel', onWheel, { passive: false })
  window.addEventListener('pointermove', onMouse)
  document.addEventListener('mouseout', onMouseOut)
  window.addEventListener('keydown', onKeyDown)
  window.addEventListener('keyup', onKeyUp)
  window.addEventListener('blur', onBlur)

  let slid = 0
  place()
  return {
    frame(seconds, atEdges = true) {
      let across = 0
      let up = 0
      for (const code of new Set([...held, ...tapped])) {
        const [x, z] = PAN_KEYS[code] ?? [0, 0]
        across += x
        up += z
      }
      // A tap gets one frame's pan even when the frame is quicker than the tap's own share.
      const tap = [...tapped].some((c) => !held.has(c))
      tapped.clear()
      // At the window's edges, as the city builders pan; a line being drawn goes on with the view.
      const edge = PLAN_LOOK.edgePanPixels, side = mouse && atEdges && (!press || press.line) ? { x: Number(mouse.x >= window.innerWidth - 1 - edge) - Number(mouse.x <= edge), y: Number(mouse.y <= edge) - Number(mouse.y >= window.innerHeight - 1 - edge) } : { x: 0, y: 0 }
      rested = (side.x || side.y) && document.elementFromPoint(mouse!.x, mouse!.y) === canvas ? rested + seconds : 0
      if (rested >= PLAN_LOOK.edgePanAfter) { across += side.x; up += side.y }
      if (across || up) slid++
      if (across || up) show({ ...view, target: add(view.target, panBy(across, up, tap ? PLAN_LOOK.panStepSeconds : seconds, view.step)) })
      place()
      updateHover()
      if (press?.dragging && press.line && hovered && (across || up)) {
        press.line = drawTo(press.line, hovered.cell)
        onDraw?.(press.line, false)
      }
    },
    view: () => view,
    nearest(step) { nearest = step },
    slid: () => slid,
    moves: () => slid + zoomed,
    hover: () => hovered,
    focus(target, step) {
      show({ target, step: Math.min(view.step, step) })
    },
    show,
    light(on) {
      lit = on
      highlight.visible = lit && hovered !== null
    },
    dispose() {
      canvas.removeEventListener('pointerdown', onDown)
      canvas.removeEventListener('pointermove', onMove)
      canvas.removeEventListener('pointerup', onUp)
      canvas.removeEventListener('pointercancel', onCancel)
      canvas.removeEventListener('pointerleave', onLeave)
      canvas.removeEventListener('wheel', onWheel)
      window.removeEventListener('pointermove', onMouse)
      document.removeEventListener('mouseout', onMouseOut)
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', onBlur)
      highlight.removeFromParent()
      highlight.geometry.dispose()
      highlight.material.dispose()
    },
  }
}
