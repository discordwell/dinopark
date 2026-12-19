/**
 * The builder's and the console's camera (R38): one fixed 2:1 dimetric angle through an
 * orthographic lens, zoomed in steps, its target clamped to the site. Pure placement and picking;
 * src/game/builder/isoPointer.ts turns the mouse, the keys and fingers into moves of this view.
 */
import { OrthographicCamera, Plane, Raycaster, Vector2, Vector3 } from 'three'
import { PLAN_LOOK } from '../../core/data/planLook.ts'
import type { Bounds, Vec2 } from '../../core/geom/vec2.ts'

/**
 * What the camera looks at and how far in it is zoomed: an index into PLAN_LOOK.zoomSteps, which may
 * fall between two steps (a view framed to fit what is built); the wheel and a pinch move one step.
 */
export interface IsoView {
  readonly target: Vec2
  readonly step: number
}

const YAW = (PLAN_LOOK.iso.yawDegrees * Math.PI) / 180
const PITCH = (PLAN_LOOK.iso.pitchDegrees * Math.PI) / 180
/** From the target toward the camera. */
const BACK = new Vector3(Math.sin(YAW) * Math.cos(PITCH), Math.sin(PITCH), Math.cos(YAW) * Math.cos(PITCH))
/** Far enough back that nothing on the site is behind the camera. */
const DISTANCE = 2000

/** The ground direction that runs to the right of the screen, and the one that runs up it (away from the camera). */
export const SCREEN_RIGHT: Vec2 = { x: Math.cos(YAW), z: -Math.sin(YAW) }
export const SCREEN_UP: Vec2 = { x: -Math.sin(YAW), z: -Math.cos(YAW) }

const LAST = PLAN_LOOK.zoomSteps.length - 1

/** Half the view's height in metres at `step`; between two steps it grows by the same ratio as from one to the next. */
export function halfHeight(step: number): number {
  const s = Math.max(0, Math.min(LAST, step))
  const i = Math.min(LAST - 1, Math.floor(s))
  const below = PLAN_LOOK.zoomSteps[i]!
  return below * (PLAN_LOOK.zoomSteps[i + 1]! / below) ** (s - i)
}

/** The step, whole or between two, at which the view is `half` metres half-height, kept within the steps. */
export function stepFor(half: number): number {
  const steps = PLAN_LOOK.zoomSteps
  if (half <= steps[0]!) return 0
  if (half >= steps[LAST]!) return LAST
  const i = steps.findIndex((h) => h > half) - 1
  return i + Math.log(half / steps[i]!) / Math.log(steps[i + 1]! / steps[i]!)
}

export function createIsoCamera(): OrthographicCamera {
  return new OrthographicCamera(-1, 1, 1, -1, 1, DISTANCE * 3)
}

/** Places `camera` for `view` on a canvas `aspect` wide for its height. */
export function applyIso(camera: OrthographicCamera, view: IsoView, aspect: number): void {
  const h = halfHeight(view.step)
  camera.left = -h * aspect
  camera.right = h * aspect
  camera.top = h
  camera.bottom = -h
  camera.position.set(view.target.x + BACK.x * DISTANCE, BACK.y * DISTANCE, view.target.z + BACK.z * DISTANCE)
  camera.up.set(0, 1, 0)
  camera.lookAt(view.target.x, 0, view.target.z)
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
}

export const clampIso = (view: IsoView, bounds: Bounds): IsoView => ({
  target: { x: Math.min(bounds.max.x, Math.max(bounds.min.x, view.target.x)), z: Math.min(bounds.max.z, Math.max(bounds.min.z, view.target.z)) },
  step: Math.max(0, Math.min(LAST, view.step)),
})

/** The share of the view's height kept clear at its top and bottom (the bar, the advisor) when it frames ground. */
export interface FitRoom {
  readonly top: number
  readonly bottom: number
}

/**
 * The closest view that shows all of `ground` (a box, or the corners of an outline) on a canvas
 * `aspect` wide for its height, inside the room left between `room`'s top and bottom shares. Its zoom
 * falls between steps when that fits closer. Where the frame has room to spare one way, it leans
 * toward `lean` as far as it can with all of `ground` still inside, so the spare room is the site's
 * ground and not the land round it; with no `lean`, the ground sits in the middle of the room.
 */
export function fitIso(ground: Bounds | readonly Vec2[], aspect: number, room: FitRoom, lean?: Vec2): IsoView {
  const sin = Math.sin(PITCH)
  const corners = 'min' in ground ? boxCorners(ground) : ground
  const { halfWide, halfTall, middleRight, middleUp } = onScreen(corners)
  const clear = Math.max(0.2, 1 - room.top - room.bottom)
  const step = stepFor(Math.max(halfTall / clear, halfWide / aspect))
  const h = halfHeight(step)
  // The room's middle is this far above the view's (screen metres): the view's own middle sits that far below.
  const shift = (room.bottom - room.top) * h
  const spareRight = Math.max(0, h * aspect - halfWide)
  const spareUp = Math.max(0, h * clear - halfTall)
  const toward = (want: number, middle: number, spare: number) => Math.min(middle + spare, Math.max(middle - spare, want))
  const right = lean ? toward(lean.x * SCREEN_RIGHT.x + lean.z * SCREEN_RIGHT.z, middleRight, spareRight) : middleRight
  const upOnScreen = lean ? toward((lean.x * SCREEN_UP.x + lean.z * SCREEN_UP.z) * sin, middleUp, spareUp) : middleUp
  // A point on the ground is `right` along SCREEN_RIGHT and `up / sin` along SCREEN_UP (the screen's up is foreshortened).
  const up = (upOnScreen - shift) / sin
  const target = { x: SCREEN_RIGHT.x * right + SCREEN_UP.x * up, z: SCREEN_RIGHT.z * right + SCREEN_UP.z * up }
  return { target, step }
}

/**
 * The view the builder opens and glides to: the fit of `ground` inside the room the panels leave,
 * PLAN_LOOK.openingNearer steps nearer about the same target, so one step out is that fit again.
 */
export function openingIso(ground: Bounds | readonly Vec2[], aspect: number, lean?: Vec2): IsoView {
  const fit = fitIso(ground, aspect, PLAN_LOOK.openingRoom, lean)
  return { target: fit.target, step: Math.max(0, fit.step - PLAN_LOOK.openingNearer) }
}

/**
 * The opening of `ground` in the room a window `width` by `height` pixels leaves beside a panel `room.left` wide and
 * below a bar `room.top` high (art/morning2; round twenty-four, the move's page): fitted and centred in that room, the
 * fit's own step when `whole`, else openingIso's step nearer. Whole ground wider than the farthest step can fit there
 * stands from the room's left and top edges, not centred under the panel and the bar.
 */
export function roomIso(ground: Bounds | readonly Vec2[], width: number, height: number, room: { left: number; top: number }, whole: boolean, lean?: Vec2): IsoView {
  const covered = Math.min(room.left, width / 2)
  const high = Math.min(room.top, height / 2)
  const clear = Math.max(1, height - high)
  const fit = openingIso(ground, (width - covered) / clear, lean)
  const base = whole ? Math.min(LAST, fit.step + PLAN_LOOK.openingNearer) : fit.step
  // The fit is for a picture the clear room's height: the window's own view is taller by the room kept above it.
  const step = high > 0 ? stepFor(halfHeight(base) * (height / clear)) : base
  const perMetre = height / (2 * halfHeight(step))
  const sin = Math.sin(PITCH)
  // The picture moves right half the panel and down half the bar: the target moves the other way on the ground, its
  // up foreshortened by the pitch.
  const centred = along(fit.target, -covered / 2 / perMetre, high / 2 / perMetre / sin)
  if (!whole) return { target: centred, step }
  let left = Infinity
  let top = Infinity
  for (const c of 'min' in ground ? boxCorners(ground) : ground) {
    const d = { x: c.x - centred.x, z: c.z - centred.z }
    left = Math.min(left, width / 2 + (d.x * SCREEN_RIGHT.x + d.z * SCREEN_RIGHT.z) * perMetre)
    top = Math.min(top, height / 2 - (d.x * SCREEN_UP.x + d.z * SCREEN_UP.z) * sin * perMetre)
  }
  return { target: along(centred, -Math.max(0, covered - left) / perMetre, Math.max(0, high - top) / perMetre / sin), step }
}

/** `from` moved `right` metres along the screen's right and `up` along its up, on the ground. */
const along = (from: Vec2, right: number, up: number): Vec2 => ({ x: from.x + SCREEN_RIGHT.x * right + SCREEN_UP.x * up, z: from.z + SCREEN_RIGHT.z * right + SCREEN_UP.z * up })

const boxCorners = (b: Bounds): Vec2[] => [b.min, { x: b.max.x, z: b.min.z }, b.max, { x: b.min.x, z: b.max.z }]

/**
 * Half the width and half the height, in view metres, that `corners` cover on screen seen from `yaw`
 * (radians), and where their middle lies along the screen's right and (unforeshortened) up.
 */
function onScreen(corners: readonly Vec2[], yaw = YAW): { halfWide: number; halfTall: number; middleRight: number; middleUp: number } {
  const sin = Math.sin(PITCH)
  const right = { x: Math.cos(yaw), z: -Math.sin(yaw) }
  const up = { x: -Math.sin(yaw), z: -Math.cos(yaw) }
  const across = corners.map((c) => c.x * right.x + c.z * right.z)
  const tall = corners.map((c) => (c.x * up.x + c.z * up.z) * sin)
  const [left, rightmost, low, high] = [Math.min(...across), Math.max(...across), Math.min(...tall), Math.max(...tall)]
  return { halfWide: (rightmost - left) / 2, halfTall: (high - low) / 2, middleRight: (left + rightmost) / 2, middleUp: (low + high) / 2 }
}

/**
 * A camera at the plan's angle that fits `ground` exactly to a picture `aspect` wide for its height, at
 * no zoom step: the ground's middle at the picture's middle, `margin` of the half-height spare for what
 * stands up off the ground. `northUp` turns it to look due north at the same pitch, so the site's edges
 * run across and straight up the picture (the breach's held map; the builder never turns).
 */
export function isoPictureCamera(ground: Bounds, aspect: number, margin = 0.04, northUp = false): OrthographicCamera {
  const yaw = northUp ? 0 : YAW
  const { halfWide, halfTall } = onScreen(boxCorners(ground), yaw)
  const h = Math.max(halfTall, halfWide / aspect) * (1 + margin)
  const camera = createIsoCamera()
  const middle = { x: (ground.min.x + ground.max.x) / 2, z: (ground.min.z + ground.max.z) / 2 }
  applyIso(camera, { target: middle, step: 0 }, aspect)
  if (northUp) {
    // From due south, as high: the same pitch, the turn alone changed.
    camera.position.set(middle.x, BACK.y * DISTANCE, middle.z + Math.cos(PITCH) * DISTANCE)
    camera.lookAt(middle.x, 0, middle.z)
    camera.updateMatrixWorld()
  }
  camera.left = -h * aspect
  camera.right = h * aspect
  camera.top = h
  camera.bottom = -h
  camera.updateProjectionMatrix()
  return camera
}

const GROUND = new Plane(new Vector3(0, 1, 0), 0)
const raycaster = new Raycaster()

/** The ground point at a pixel of a canvas, in CSS pixels relative to its top-left corner. */
export function isoGroundAt(camera: OrthographicCamera, width: number, height: number, px: number, py: number): Vec2 | null {
  raycaster.setFromCamera(new Vector2((px / width) * 2 - 1, 1 - (py / height) * 2), camera)
  const hit = raycaster.ray.intersectPlane(GROUND, new Vector3())
  return hit && { x: hit.x, z: hit.z }
}

/** Where a ground point lands on the canvas, in CSS pixels relative to its top-left corner. */
export function isoScreenAt(camera: OrthographicCamera, width: number, height: number, x: number, z: number, y = 0): { x: number; y: number } {
  const p = new Vector3(x, y, z).project(camera)
  return { x: ((p.x + 1) / 2) * width, y: ((1 - p.y) / 2) * height }
}

/**
 * The view zoomed by `by` steps (negative zooms in) about a ground point, which stays under the same
 * pixel. A view framed between two steps keeps its fraction, so one step out of the opening view is
 * the fit it was made from (openingIso).
 */
export function zoomAbout(view: IsoView, by: number, about: Vec2, bounds: Bounds): IsoView {
  const step = Math.max(0, Math.min(LAST, view.step + by))
  const k = halfHeight(step) / halfHeight(view.step)
  // In an orthographic view, a point keeps its pixel when its offset from the target scales with the zoom.
  const target = { x: about.x + (view.target.x - about.x) * k, z: about.z + (view.target.z - about.z) * k }
  return clampIso({ target, step }, bounds)
}
