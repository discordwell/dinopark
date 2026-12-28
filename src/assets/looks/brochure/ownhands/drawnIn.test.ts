/** The owner, 2026-12-27: "Fix clipping." His hands are drawn over the world, so a gun held out at a wall is seen in the wall (rig.ts DRAWN_IN, src/core/breach/gunRoom.ts). */
import { type Mesh, Vector3 } from 'three'
import { expect, it } from 'vitest'
import type { OwnHands } from '../../../../contract/ownHands.ts'
import { PLAYER } from '../../../../core/data/breach.ts'
import type { Press } from '../ink.ts'
import { gunAt } from './measure.ts'
import { createHands } from './rig.ts'

const rig = createHands({ night: true, stock: undefined } as unknown as Press)
const now: OwnHands = {
  gun: 'revolver', drawn: 1, raised: 0, aim: { yaw: 0, pitch: 0 }, hammer: 0, trigger: 0, turned: 0, turn: 0, chambers: ['live', 'live', 'live', 'live', 'live', 'live'], shot: null, open: 0, loading: null, palm: 0, magazine: null,
  reach: null, took: null, walk: { metres: 0, pace: 'still' }, low: 0, seconds: 3, hurt: false, binding: null, bound: false,
}
/** How far out before his eye anything of what he holds is, metres. */
function farthest(h: Partial<OwnHands>, of = /./): number {
  rig.pose({ ...now, ...h })
  rig.root.updateMatrixWorld(true)
  let far = 0
  const p = new Vector3()
  rig.root.traverseVisible((o) => {
    const mesh = o as Mesh, at = mesh.isMesh ? mesh.geometry.getAttribute('position') : undefined
    if (at === undefined || !of.test(mesh.name) || /flash|smoke/.test(mesh.name)) return
    for (let i = 0; i < at.count; i++) far = Math.max(far, -p.fromBufferAttribute(at, i).applyMatrix4(mesh.matrixWorld).z)
  })
  return far
}

it('nothing he holds is in a wall before him, however near it is, at the hip and at the eye, with either gun, upright and down', () => {
  for (const gun of ['revolver', 'rifle'] as const) for (const raised of [0, 0.5, 1]) for (const low of [0, 1]) for (let ahead: number = PLAYER.radius; ahead < 1.4; ahead += 0.05) {
    expect(farthest({ gun, raised, low, ahead }), `${gun}, raised ${raised}, down ${low}, a wall at ${ahead.toFixed(2)} m`).toBeLessThan(Math.max(ahead, 0.4) + 0.045)
  }
})
it('with room before him it is held as it always was', () => {
  expect(farthest({ raised: 1 })).toBeGreaterThan(0.6)
  expect(farthest({ raised: 1, ahead: 1.2 })).toBeCloseTo(farthest({ raised: 1 }), 6)
})
// The jeep's door and the rack are on his right as he comes to them: his hand was behind the gun.
it('his hand gone out to his right is not behind his gun', () => {
  const p = new Vector3()
  /** Where a part of him is before his eye: its middle, a share of a metre to the side and up for each metre ahead, and how far that reaches. */
  const seenAt = (names: RegExp): { readonly x: [number, number]; readonly y: [number, number] } => {
    const x: [number, number] = [Infinity, -Infinity], y: [number, number] = [Infinity, -Infinity]
    rig.root.traverseVisible((o) => { const mesh = o as Mesh, at = mesh.isMesh && names.test(mesh.name) ? mesh.geometry.getAttribute('position') : undefined; for (let i = 0; at !== undefined && i < at.count; i++) { p.fromBufferAttribute(at, i).applyMatrix4(mesh.matrixWorld); if (p.z > -0.05) continue; const [a, b] = [p.x / -p.z, p.y / -p.z]; x[0] = Math.min(x[0], a); x[1] = Math.max(x[1], a); y[0] = Math.min(y[0], b); y[1] = Math.max(y[1], b) } })
    return { x, y }
  }
  for (const gun of ['revolver', 'rifle'] as const) for (const grip of ['take', 'press', 'lever'] as const) for (const x of [0.18, 0.3]) for (const y of [-0.25, -0.05]) {
    rig.pose({ ...now, gun, ahead: 0.5, reach: { grip, at: { x, y, z: -0.6 }, share: 1, done: null, strain: 0 } })
    rig.root.updateMatrixWorld(true)
    const hand = seenAt(/^left hand$/), its = seenAt(gun === 'revolver' ? /^(frame|hammer|crane|yoke|cylinder|drum)$/ : /stock and barrel|magazine/)
    expect(its.y[1], `${gun}, ${grip} at ${x}, ${y}: the gun's top against the hand's middle`).toBeLessThan((hand.y[0] + hand.y[1]) / 2)
  }
})
it('his arm at a wheel, wherever that is before him, goes past his gun and not through it', () => {
  const p = new Vector3(), solids = Object.entries(gunAt(0, 0)).filter(([part]) => part !== 'his right hand' && part !== 'rod')
  for (const x of [-0.3, -0.15, 0, 0.15, 0.3]) for (const y of [-0.3, -0.05, 0.1]) for (const [done, low] of [[0, 0], [0.1, 0], [0.3, 0], [null, 0], [null, 1], [0.3, 1]] as const) for (const grip of ['wheel', 'crank', 'lever', 'press', 'take', 'arm'] as const) {
    // Down, only his hand on his arm is looked at.
    if (low === 1 && grip !== 'arm') continue
    rig.pose({ ...now, low, reach: { grip, at: { x, y, z: -0.62 }, share: 1, done, strain: 0, ...(grip === 'wheel' ? { rim: 0.2 } : {}) } })
    rig.root.updateMatrixWorld(true)
    const back = rig.root.getObjectByName('revolver')!.matrixWorld.clone().invert()
    for (const name of ['left hand', 'left sleeve']) {
      const mesh = rig.root.getObjectByName(name) as Mesh, at = mesh.geometry.getAttribute('position')
      let deep = 0, what = ''
      for (let i = 0; i < at.count; i++) { p.fromBufferAttribute(at, i).applyMatrix4(mesh.matrixWorld).applyMatrix4(back); for (const [part, solid] of solids) if (-solid(p) > deep) { deep = -solid(p); what = part } }
      expect(deep, `${name} in the ${what}, ${grip} at ${x}, ${y}, ${done}, down ${low}`).toBeLessThan(0.004)
    }
  }
})
