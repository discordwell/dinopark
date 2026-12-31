/**
 * lane/no-screen, 2026-12-22 (R237): your own hands on the camera: the art's rig (src/assets/looks/brochure/ownHands.ts) posed each
 * frame from what the view says they do (FirstPersonView.hands). This file adds only what belongs to frames and not to rules: the gun comes up and
 * goes down over a moment, the free hand goes out and comes back, and a place in the world becomes a place before the eye.
 */
import * as T from 'three'
import type { OwnHandsView, WorldReach } from '../../contract/ownHands.ts'
import type { Vec3 } from '../../contract/view.ts'
import { lookStock } from '../../assets/looks/brochure/index.ts'
import { createOwnHands } from '../../assets/looks/brochure/ownHands.ts'
import { BOTTLES } from '../../core/data/bottles.ts'
import { createFallenCases } from './cases.ts'
import { createHandsBetween } from './handsBetween.ts'

/** Seconds the gun takes to come into the frame or leave it, and the free hand to go out and to come back. [guess] */
const EASE = { drawn: 0.4, out: 0.42, back: 0.26, follow: 0.12, holds: 0.035 } as const

/** Moves `from` toward `to` by at most `step`. */
export const toward = (from: number, to: number, step: number): number => (Math.abs(to - from) <= step ? to : from + Math.sign(to - from) * step)

/** The free hand's reach as frames go: the last thing it went to, how far out it is, and where that is now. */
export function createReach(): (want: WorldReach | null, seconds: number) => { readonly to: WorldReach; readonly share: number } | null {
  let last: WorldReach | null = null
  let share = 0
  return (want, seconds) => {
    if (want !== null) {
      // From one thing to another it swings over; a bar it holds it goes down with at once.
      const k = last === null || share === 0 || want.done !== null ? 1 : 1 - Math.exp(-seconds / EASE.follow)
      const was = last?.at ?? want.at
      last = { ...want, at: { x: was.x + (want.at.x - was.x) * k, y: was.y + (want.at.y - was.y) * k, z: was.z + (want.at.z - was.z) * k } }
      share = toward(share, 1, seconds / EASE.out)
    } else {
      share = toward(share, 0, seconds / EASE.back)
      if (last !== null && last.done !== null) last = { ...last, done: null, strain: 0 }
    }
    if (share <= 0 || last === null) return null
    return { to: last, share: share * share * (3 - 2 * share) }
  }
}

/** R433: the bottle in his hand as frames go: how far it is held out, and to where; carried again it comes back the way it went. */
export function createHeldOut(): (bottle: OwnHandsView['bottle'], seconds: number) => { readonly at: Vec3; readonly way: Vec3; readonly share: number } | null {
  let last: { readonly at: Vec3; readonly way: Vec3 } | null = null, share = 0
  return (bottle, seconds) => {
    const want = bottle?.held
    if (bottle === undefined) { last = null; share = 0; return null }
    if (want !== undefined) {
      const k = last === null || share === 0 ? 1 : 1 - Math.exp(-seconds / EASE.holds), mix = (a: Vec3, b: Vec3): Vec3 => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k })
      last = { at: mix(last?.at ?? want.at, want.at), way: mix(last?.way ?? want.way, want.way) }
    }
    share = toward(share, want === undefined ? 0 : 1, seconds / EASE.out)
    return last === null || share <= 0 ? null : { ...last, share }
  }
}

/**
 * How far the eye goes down with your weight on a lever's bar (all the way home), and to pick something off the ground, metres; and `arm`: you lean
 * in to a bar farther off than this, for the hand goes out to it from a step back and an arm is no longer than it is. [guess]
 */
const LEAN = { lever: 0.46, arm: 0.95, ground: 0.34, groundSeconds: 0.28, ease: 0.1, /** R433: he bends down to one he holds a bottle to (BOTTLES.bends), slowly. */ bendsEase: 0.35, /** R447: with his arm in behind a terminal, so far toward its wall, and down. */ behind: 0.24, stoops: 0.09, behindEase: 0.24 } as const

/** Where your body puts your eye this frame, off where you stand (metres, the world's axes): on to the bar you are leaning on, down to what you pick up, and back in a moment. */
export function createLean(): (hands: OwnHandsView | null, eye: { readonly x: number; readonly y: number; readonly z: number }, seconds: number) => T.Vector3 | null {
  const off = new T.Vector3()
  const to = new T.Vector3()
  let bent = 0, leans: number = LEAN.ease
  return (hands, eye, seconds) => {
    const r = hands?.reach ?? null, teat = hands?.bottle?.held?.at
    to.set(0, 0, 0)
    bent = teat !== undefined ? 1 : Math.max(0, bent - seconds)
    if (teat !== undefined) {
      // Down more than on.
      const far = Math.hypot(teat.x - eye.x, teat.y - eye.y, teat.z - eye.z)
      to.set((teat.x - eye.x) * 0.45, teat.y - eye.y, (teat.z - eye.z) * 0.45).setLength(Math.min(BOTTLES.bends.most, Math.max(0, far - BOTTLES.bends.far)))
    } else if (r !== null && r.grip === 'lever' && r.done !== null) {
      const [x, z] = [r.at.x - eye.x, r.at.z - eye.z]
      const far = Math.hypot(x, z)
      const on = Math.max(0, far - LEAN.arm) / Math.max(far, 1e-6)
      to.set(x * on, -0.05 - LEAN.lever * r.done, z * on)
      leans = LEAN.ease
    } else if (r?.behind !== undefined && r.done !== null) {
      to.set(r.behind.into.x * LEAN.behind, -LEAN.stoops, r.behind.into.z * LEAN.behind).multiplyScalar(r.behind.in)
      leans = LEAN.behindEase
    } else if (hands?.took != null && hands.took.own !== true && hands.took.seconds < LEAN.groundSeconds) to.y = -LEAN.ground
    off.lerp(to, 1 - Math.exp(-seconds / (bent > 0 ? LEAN.bendsEase : leans)))
    return off.lengthSq() < 1e-6 ? null : off
  }
}

/** A place of the world before the eye. */
const seen = (at: Vec3, camera: T.Camera): Vec3 => { const q = new T.Vector3(at.x, at.y, at.z).applyMatrix4(camera.matrixWorldInverse); return { x: q.x, y: q.y, z: q.z } }
const along = (way: Vec3, camera: T.Camera): Vec3 => { const q = new T.Vector3(way.x, way.y, way.z).transformDirection(camera.matrixWorldInverse); return { x: q.x, y: q.y, z: q.z } }

export interface OwnHandsLayer {
  /** The rig's root, under the eye. */
  readonly root: T.Object3D
  /** Poses the hands, or hides them (`hands` null: the night has none, or the guard post's scene plays its own). */
  draw(hands: OwnHandsView | null, camera: T.Camera, seconds: number): void
  /** Seconds since the shot whose light is still out there, or null. */
  readonly flash: () => number | null
  dispose(): void
}

/** `lay`: stands what has fallen from his hands in the world. */
export function createOwnHandsLayer(eye: T.Object3D, prepare: (root: T.Object3D) => void, lay: (fallen: T.Object3D) => void): OwnHandsLayer {
  const rig = createOwnHands(lookStock('breach'))
  prepare(rig.root)
  rig.root.visible = false
  eye.add(rig.root)
  // R447: his arm behind a terminal is hidden by it: it is drawn at the depth it stands at, and not over the world as his hands else are.
  const arm = rig.free.map((mesh) => ({ mesh, over: mesh.material, there: mesh.userData.unheld as T.Material }))
  const cases = createFallenCases(lookStock('breach'))
  lay(cases.mesh)
  const reach = createReach(), holds = createHeldOut(), frames = createHandsBetween()
  let drawn = 0
  let shot: number | null = null
  const p = new T.Vector3()
  return {
    root: rig.root,
    draw(given, camera, seconds) {
      rig.root.visible = given !== null
      if (given === null) {
        cases.frame([], () => new T.Matrix4(), seconds)
        drawn = 0
        shot = null
        reach(null, 1)
        return
      }
      const hands = frames(given, seconds)
      // Taken up off the counter (R271) it is in the frame from the first.
      drawn = hands.lies ? hands.drawn : toward(drawn, hands.gun === null ? 0 : hands.drawn, seconds / EASE.drawn)
      shot = hands.shot
      const out = reach(hands.reach, seconds), { bottle: carried, ...rest } = hands, teat = holds(carried, seconds)
      camera.updateMatrixWorld()
      const hid = (out?.to.grip === 'behind' && out.to.done !== null) || (hands.torn !== undefined && hands.torn.seconds < 0.16)
      for (const { mesh, over, there } of arm) mesh.material = hid && there !== undefined ? there : over
      const at = out === null ? null : p.set(out.to.at.x, out.to.at.y, out.to.at.z).applyMatrix4(camera.matrixWorldInverse)
      const bottle = carried === undefined ? {} : { bottle: { parts: carried.parts, took: carried.took, ...(teat === null ? {} : { held: { at: seen(teat.at, camera), way: along(teat.way, camera), share: teat.share } }) } }
      rig.pose({ ...rest, ...bottle, drawn: drawn * drawn * (3 - 2 * drawn), reach: out === null || at === null ? null : { ...out.to, at: { x: at.x, y: at.y, z: at.z }, up: along({ x: 0, y: 1, z: 0 }, camera), ...(out.to.across === undefined ? {} : { across: along(out.to.across, camera) }), ...(out.to.behind === undefined ? {} : { behind: { ...out.to.behind, into: along(out.to.behind.into, camera) } }), share: out.share }, ...(hands.torn === undefined ? {} : { torn: { ...hands.torn, at: seen(hands.torn.at, camera) } }), ...(hands.wheel === undefined ? {} : { wheel: { ...hands.wheel, left: seen(hands.wheel.left, camera), right: seen(hands.wheel.right, camera), ...(hands.wheel.ways === undefined ? {} : { ways: { left: along(hands.wheel.ways.left, camera), right: along(hands.wheel.ways.right, camera) } }), up: along({ x: 0, y: 1, z: 0 }, camera) } }) }, seconds)
      rig.root.updateWorldMatrix(true, false)
      cases.frame(hands.cases ?? [], (k) => new T.Matrix4().multiplyMatrices(rig.root.matrixWorld, rig.starred[k]!), seconds)
    },
    flash: () => shot,
    dispose() {
      cases.dispose()
      rig.root.removeFromParent()
      rig.dispose()
    },
  }
}
