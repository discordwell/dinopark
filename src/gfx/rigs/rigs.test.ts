import { PerspectiveCamera, Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import { forward } from '../../core/geom/vec2.ts'
import { createFirstPersonRig, type EyePose } from './firstPerson.ts'
import { applyTopDown, clampView, panView, rotateView, zoomView, type TopDownLimits } from './topDown.ts'

const pose: EyePose = { x: 3, z: -4, yaw: 0, pitch: 0, eyeHeight: 1.6 }
const looking = (camera: PerspectiveCamera) => camera.getWorldDirection(new Vector3())

describe('first-person rig', () => {
  it('puts the eye at the pose and looks the way the core says the yaw faces', () => {
    const camera = new PerspectiveCamera()
    const rig = createFirstPersonRig(camera)
    for (const yaw of [0, 0.5, Math.PI / 2, 2, -2.5]) {
      rig.frame({ ...pose, yaw }, 0, 0)
      expect(camera.position.toArray()).toEqual([3, 1.6, -4])
      const dir = looking(camera)
      expect(dir.x).toBeCloseTo(forward(yaw).x, 9)
      expect(dir.z).toBeCloseTo(forward(yaw).z, 9)
    }
    rig.frame({ ...pose, pitch: 0.4 }, 0, 0)
    expect(looking(camera).y).toBeCloseTo(Math.sin(0.4), 9)
  })

  it('raises the head mid-step and brings it back down each footstep', () => {
    const camera = new PerspectiveCamera()
    const rig = createFirstPersonRig(camera, { bob: 0.04, stride: 0.8 })
    rig.frame(pose, 0.4, 0)
    expect(camera.position.y).toBeCloseTo(1.64, 9)
    rig.frame(pose, 0.8, 0)
    expect(camera.position.y).toBeCloseTo(1.6, 9)
    const still = createFirstPersonRig(camera, { bob: 0 })
    still.frame(pose, 0.4, 0)
    expect(camera.position.toArray()).toEqual([3, 1.6, -4])
  })

  it('shakes after a hit and settles back to the pose within half a second', () => {
    const camera = new PerspectiveCamera()
    const rig = createFirstPersonRig(camera)
    rig.frame(pose, 0, 10)
    const calm = camera.quaternion.clone()
    rig.hit(10)
    rig.frame(pose, 0, 10.05)
    expect(camera.quaternion.angleTo(calm)).toBeGreaterThan(0.005)
    rig.frame(pose, 0, 10.5)
    expect(camera.quaternion.angleTo(calm)).toBe(0)
  })
})

describe('top-down rig', () => {
  const limits: TopDownLimits = { bounds: { min: { x: -20, z: -20 }, max: { x: 20, z: 20 } }, minDistance: 8, maxDistance: 60 }
  const view = { target: { x: 4, z: -6 }, distance: 30, turns: 0 }

  it('centres the target on screen at every quarter turn, from the right distance', () => {
    const camera = new PerspectiveCamera(50, 16 / 9)
    for (let turns = 0; turns < 4; turns++) {
      applyTopDown(camera, { ...view, turns })
      const onScreen = new Vector3(4, 0, -6).project(camera)
      expect(onScreen.x).toBeCloseTo(0, 9)
      expect(onScreen.y).toBeCloseTo(0, 9)
      expect(camera.position.distanceTo(new Vector3(4, 0, -6))).toBeCloseTo(30, 9)
    }
  })

  it('pans along the view, turns in quarters about the target, and stays in its limits', () => {
    expect(panView(view, limits, 0, 2).target).toEqual({ x: 4, z: -8 })
    const turned = rotateView(view, 1)
    const across = panView(turned, limits, 2, 0).target
    expect(across.x).toBeCloseTo(4, 9)
    expect(across.z).toBeCloseTo(-8, 9)
    expect(rotateView(rotateView(rotateView(turned, 1), 1), 1)).toEqual(view)
    expect(rotateView(view, -1).turns).toBe(3)
    expect(panView(view, limits, 100, -100).target).toEqual({ x: 20, z: 20 })
    expect(zoomView(view, limits, 10).distance).toBe(60)
    expect(zoomView(view, limits, 0.01).distance).toBe(8)
    expect(clampView({ ...view, target: { x: -50, z: 0 } }, limits).target).toEqual({ x: -20, z: 0 })
  })
})
