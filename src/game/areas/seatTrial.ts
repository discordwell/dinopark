/**
 * TRIAL ONLY (R405, point 1): the area's own day scene through a perspective lens at a train's front seat. Nothing in the game opens
 * it: a script sets `window.__seat`. It goes again when the seat is built, or when it is not.
 */
import { BackSide, Color, Group, Matrix4, Mesh, PerspectiveCamera, Quaternion, ShaderMaterial, SphereGeometry, Vector3, type Object3D, type Scene } from 'three'

export interface SeatTrial {
  /** The ride, and which of its trains. */
  readonly ride: number
  readonly train: number
  /** Radians the head is turned to the left, and up. */
  readonly yaw: number
  readonly pitch: number
  readonly fov: number
  /** The eye in the front car's own metres. */
  readonly eye: readonly [number, number, number]
  /** How much of the track's lean the head goes along with. */
  readonly roll: number
  /** A sky over it, and the flat pictures of the other areas put away. */
  readonly sky: boolean
  /** The size of the animal's head on the bow: 1 as the day has it, 0 none. */
  readonly head?: number
  /** Where to stand in place of a car: the area's metres, and which way is ahead. */
  readonly at?: { readonly x: number; readonly y: number; readonly z: number; readonly facing: number }
}
interface TrialWindow { __seat?: SeatTrial | null; __fronts?: Map<string, Object3D>; __at?: Record<string, { s: number; stands: boolean }> }
const page = (): TrialWindow => window as unknown as TrialWindow
export const seatTrial = (): SeatTrial | null => (typeof window === 'undefined' ? null : page().__seat ?? null)
export const frontIs = (ride: number, train: number, car: Object3D, s: number, stands: boolean): void => {
  ;(page().__fronts ??= new Map()).set(`${ride}:${train}`, car)
  ;(page().__at ??= {})[`${ride}:${train}`] = { s, stands }
}

let sky: Mesh | null = null
function skyIn(scene: Scene): Mesh {
  if (!sky) {
    sky = new Mesh(new SphereGeometry(6000, 32, 24), new ShaderMaterial({
      side: BackSide, depthWrite: false,
      uniforms: { high: { value: new Color('#5cc6e6').convertLinearToSRGB() }, low: { value: new Color('#fff3cf').convertLinearToSRGB() } },
      vertexShader: 'varying vec3 v; void main() { v = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform vec3 high, low; varying vec3 v; void main() { float k = pow(clamp(v.y * 1.5, 0.0, 1.0), 0.55); gl_FragColor = vec4(mix(low, high, k), 1.0); }',
    }))
    sky.renderOrder = -10
    sky.frustumCulled = false
  }
  if (!sky.parent) scene.add(sky)
  return sky
}

const lens = new PerspectiveCamera(70, 1, 0.25, 9000)
/** The lens for this frame, or null where there is none; `flat`: what is only a picture from above. */
export function trialLens(scene: Scene, flat: readonly Object3D[]): PerspectiveCamera | null {
  const t = seatTrial(), car = t && page().__fronts?.get(`${t.ride}:${t.train}`)
  if (sky) sky.visible = !!t?.sky
  if (!t || (!car && !t.at)) return null
  const at = new Vector3(), turn = new Quaternion()
  if (t.at) { at.set(t.at.x, t.at.y, t.at.z); turn.setFromAxisAngle(new Vector3(0, 1, 0), t.at.facing) }
  else {
    car!.updateWorldMatrix(true, false)
    const m = car!.matrixWorld
    at.set(...t.eye).applyMatrix4(m)
    const ahead = new Vector3(0, 0, 1).transformDirection(m), up = new Vector3(0, 1, 0).transformDirection(m).lerp(new Vector3(0, 1, 0), 1 - t.roll).normalize()
    const right = new Vector3().crossVectors(ahead, up).normalize(), top = new Vector3().crossVectors(right, ahead)
    turn.setFromRotationMatrix(new Matrix4().makeBasis(right.negate(), top, ahead))
  }
  lens.position.copy(at)
  // A lens looks down its own -Z: turned about to the car's +Z first, then by the head.
  lens.quaternion.copy(turn).multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), Math.PI + t.yaw)).multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), t.pitch))
  lens.fov = t.fov
  lens.aspect = innerWidth / innerHeight
  lens.updateProjectionMatrix()
  lens.updateMatrixWorld()
  if (t.sky) { skyIn(scene).position.copy(at); sky!.visible = true; for (const o of flat) o.visible = false }
  return lens
}
export type { Group }
