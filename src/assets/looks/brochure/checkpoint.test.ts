import { expect, it } from 'vitest'
import { Group, Mesh, Vector3 } from 'three'
import { assetSpec, type AssetName } from '../../../contract/asset-names.ts'
import { getAsset } from '../../registry.ts'
import { bearingLines } from './pencil.ts'
import { issue, checkpointEye } from './pistol.ts'

function mounted(name: AssetName, variant = 0) {
  const a = getAsset(name, assetSpec(name).size, variant, 'breach')
  new Group().add(a.root)
  return a
}
it('projects the estimated sector and circle as ground distances through the same rotated anisotropic crop', () => {
  const project = (x: number, z: number) => [19 + 0.2 * (x - z), 31 + 0.1 * (x + z)] as const
  for (const [radius, halfAngle] of [
    [60, 90],
    [12, 30],
    [3, 8],
  ] as const) {
    const yaw = 1.41,
      b = { x: 31, z: 24, radius, halfAngle, yaw }
    const { centre, fan, foot, ring } = bearingLines(project, b)
    expect(centre).toEqual(project(31, 24))
    const unproject = ([u, v]: readonly number[]) => {
      const a = (u! - centre[0]) * 2.5,
        d = (v! - centre[1]) * 5
      return [d + a, d - a] as const
    }
    for (const p of [...ring, ...foot]) expect(Math.hypot(...unproject(p))).toBeCloseTo(radius, 8)
    for (const i of [0, 24, 48]) {
      const [x, z] = unproject(fan[i]!)
      expect(Math.atan2(-x, -z)).toBeCloseTo(yaw + (((i - 24) / 24) * halfAngle * Math.PI) / 180)
    }
  }
})
it('flashes once, cycles, locks on the last shot and rewinds', () => {
  for (const variant of [0, 1]) {
    const a = mounted('fp.pistol', variant)
    const slide = a.root.getObjectByName('slide')!,
      flash = a.root.getObjectByName('flash')!
    for (const t of [0, 0.03, 0.37, 0]) {
      a.setPose('fire', t)
      expect(flash.visible).toBe(t === 0)
      expect(a.root.userData.lights.length).toBe(Number(t === 0))
      expect(slide.position.z).toBe(t === 0.37 && !variant ? 0 : 0.066)
    }
    a.setPose('empty', 0)
    expect(slide.position.z).toBe(0.066)
    expect(flash.visible).toBe(false)
    a.dispose()
  }
})
it('keeps the eye roots fixed and hands each issue pose to the live carry', () => {
  expect(checkpointEye('takePistol', issue.takePistol)).toEqual(checkpointEye('takeMap', 0))
  for (const [name, variant, clip, at] of [
    ['fp.pistol', 0, 'takePistol', 0],
    ['fp.hands', 4, 'takePistol', 0],
    ['fp.map', 1, 'takeMap', 0.5],
  ] as const) {
    const a = mounted(name, variant)
    const sample = (c: string, t: number) => {
      a.setPose(c, t)
      a.root.updateMatrixWorld(true)
      expect(a.root.position.length()).toBe(0)
      const points: number[] = []
      a.root.traverseVisible((o) => {
        if (!(o instanceof Mesh)) return
        const pos = o.geometry.getAttribute('position')
        const p = new Vector3()
        for (let i = 0; i < pos.count; i++)
          points.push(
            ...p
              .fromBufferAttribute(pos, i)
              .applyMatrix4(o.matrixWorld)
              .toArray()
              .map((n) => Math.round(n * 1e6)),
          )
      })
      return points
    }
    const idle = sample('idle', at),
      start = sample(clip, 0)
    expect(start).not.toEqual(idle)
    expect(sample(clip, issue[clip])).toEqual(idle)
    expect(sample(clip, 0)).toEqual(start)
    expect(sample('idle', at)).toEqual(idle)
    a.dispose()
  }
})
