import { Mesh, MeshBasicMaterial, Plane, PlaneGeometry, Raycaster, Vector2, Vector3, type Object3D, type PerspectiveCamera } from 'three'
import { cellCenter, cellOf, type Cell, type SquareGrid } from '../../core/geom/grid.ts'
import { sub, type Vec2 } from '../../core/geom/vec2.ts'
import { applyTopDown, clampView, moveTarget, panView, rotateView, zoomView, type TopDownLimits, type TopDownView } from '../../gfx/rigs/topDown.ts'

/** The canvas's place on the page in CSS pixels, as `getBoundingClientRect` gives it. */
export type CanvasRect = Pick<DOMRect, 'left' | 'top' | 'width' | 'height'>

const GROUND = new Plane(new Vector3(0, 1, 0), 0)
const raycaster = new Raycaster()

/**
 * The ground point under the pointer at (`clientX`, `clientY`), or null when that ray misses the
 * ground. Works in CSS pixels, so the canvas size and the device pixel ratio do not matter.
 */
export function pickGround(camera: PerspectiveCamera, rect: CanvasRect, clientX: number, clientY: number): Vec2 | null {
  const ndc = new Vector2(((clientX - rect.left) / rect.width) * 2 - 1, 1 - ((clientY - rect.top) / rect.height) * 2)
  raycaster.setFromCamera(ndc, camera)
  const hit = raycaster.ray.intersectPlane(GROUND, new Vector3())
  return hit && { x: hit.x, z: hit.z }
}

export interface Hover {
  readonly point: Vec2
  readonly cell: Cell
}

export interface BuilderPointer {
  /** Pans for held keys over `seconds`, then places the camera and the hover highlight. Call once per draw. */
  frame(seconds: number): void
  view(): TopDownView
  /** The ground point and cell under the pointer, if the pointer is over the park. */
  hover(): Hover | null
  /** Looks at `target` from close in. */
  focus(target: Vec2): void
  /** Removes the listeners and the highlight. */
  dispose(): void
}

export interface BuilderPointerOptions {
  canvas: HTMLCanvasElement
  camera: PerspectiveCamera
  scene: Object3D
  grid: SquareGrid
  limits: TopDownLimits
  view: TopDownView
  /** Called for a click that did not drag. */
  onPick?: (hover: Hover) => void
}

/** A press that moves less than this many CSS pixels is a click, not a drag. */
const CLICK_SLOP = 4
/** Key panning speed, in view distances per second. */
const PAN_RATE = 0.8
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
 * The builder's camera and pointer: drag the ground to pan, wheel to zoom toward the pointer, WASD or
 * arrows to pan, Q and E to turn a quarter, and a highlight on the grid cell under the pointer.
 */
export function createBuilderPointer({ canvas, camera, scene, grid, limits, view: initial, onPick }: BuilderPointerOptions): BuilderPointer {
  let view = initial
  let pointer: { x: number; y: number } | null = null
  let press: { x: number; y: number; grab: Vec2 | null; dragging: boolean } | null = null
  let hovered: Hover | null = null
  const held = new Set<string>()

  const highlight = new Mesh(
    new PlaneGeometry(grid.cellSize * 0.94, grid.cellSize * 0.94).rotateX(-Math.PI / 2),
    new MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.55, depthWrite: false }),
  )
  highlight.visible = false
  scene.add(highlight)

  const groundAt = (p: { x: number; y: number }) => pickGround(camera, canvas.getBoundingClientRect(), p.x, p.y)
  const show = (next: TopDownView) => {
    view = next
    applyTopDown(camera, view)
  }
  const updateHover = () => {
    const point = pointer && groundAt(pointer)
    const { min, max } = limits.bounds
    const inPark = point && point.x >= min.x && point.x <= max.x && point.z >= min.z && point.z <= max.z
    hovered = inPark ? { point, cell: cellOf(grid, point) } : null
    highlight.visible = hovered !== null
    if (hovered) {
      const c = cellCenter(grid, hovered.cell)
      highlight.position.set(c.x, 0.02, c.z)
    }
  }

  const onDown = (e: PointerEvent) => {
    if (e.button !== 0) return
    canvas.setPointerCapture(e.pointerId)
    // A finger has no hover: where it lands is where the pointer is.
    pointer = { x: e.clientX, y: e.clientY }
    press = { x: e.clientX, y: e.clientY, grab: groundAt(pointer), dragging: false }
  }
  const onMove = (e: PointerEvent) => {
    pointer = { x: e.clientX, y: e.clientY }
    if (press && !press.dragging) press.dragging = Math.hypot(e.clientX - press.x, e.clientY - press.y) >= CLICK_SLOP
    if (press?.dragging && press.grab) {
      // Keep the grabbed ground point under the pointer.
      const under = groundAt(pointer)
      if (under) show(moveTarget(view, limits, sub(press.grab, under)))
    }
    updateHover()
  }
  const onUp = (e: PointerEvent) => {
    if (e.button !== 0 || !press) return
    const click = !press.dragging
    press = null
    updateHover()
    if (click && hovered) onPick?.(hovered)
  }
  /** The browser took the press over (a second finger, a system gesture): it is no click. */
  const onCancel = () => {
    press = null
  }
  const onLeave = () => {
    pointer = null
    updateHover()
  }
  const onWheel = (e: WheelEvent) => {
    e.preventDefault()
    const pixels = e.deltaMode === WheelEvent.DOM_DELTA_LINE ? e.deltaY * 16 : e.deltaY
    const at = { x: e.clientX, y: e.clientY }
    const before = groundAt(at)
    show(zoomView(view, limits, Math.exp(pixels * 0.001)))
    const after = groundAt(at)
    // Zoom toward the pointer: the ground point under it stays there.
    if (before && after) show(moveTarget(view, limits, sub(before, after)))
    updateHover()
  }
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return
    if (e.code in PAN_KEYS) held.add(e.code)
    if (e.repeat) return
    if (e.code === 'KeyQ') show(rotateView(view, 1))
    if (e.code === 'KeyE') show(rotateView(view, -1))
  }
  const onKeyUp = (e: KeyboardEvent) => held.delete(e.code)
  const onBlur = () => held.clear()
  canvas.addEventListener('pointerdown', onDown)
  canvas.addEventListener('pointermove', onMove)
  canvas.addEventListener('pointerup', onUp)
  canvas.addEventListener('pointercancel', onCancel)
  canvas.addEventListener('pointerleave', onLeave)
  canvas.addEventListener('wheel', onWheel, { passive: false })
  window.addEventListener('keydown', onKeyDown)
  window.addEventListener('keyup', onKeyUp)
  window.addEventListener('blur', onBlur)

  show(view)
  return {
    frame(seconds) {
      let across = 0
      let ahead = 0
      for (const code of held) {
        const [x, z] = PAN_KEYS[code] ?? [0, 0]
        across += x
        ahead += z
      }
      if (across || ahead) {
        const length = Math.hypot(across, ahead)
        const metres = PAN_RATE * view.distance * seconds
        show(panView(view, limits, (across / length) * metres, (ahead / length) * metres))
      }
      applyTopDown(camera, view)
      updateHover()
    },
    view: () => view,
    hover: () => hovered,
    focus(target) {
      show(clampView({ ...view, target, distance: Math.min(view.distance, limits.minDistance * 4) }, limits))
    },
    dispose() {
      canvas.removeEventListener('pointerdown', onDown)
      canvas.removeEventListener('pointermove', onMove)
      canvas.removeEventListener('pointerup', onUp)
      canvas.removeEventListener('pointercancel', onCancel)
      canvas.removeEventListener('pointerleave', onLeave)
      canvas.removeEventListener('wheel', onWheel)
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', onBlur)
      highlight.removeFromParent()
      highlight.geometry.dispose()
      highlight.material.dispose()
    },
  }
}
