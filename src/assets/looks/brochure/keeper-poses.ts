import { InstancedMesh, Object3D } from 'three'
import type { AssetInstance } from '../../../contract/assets.ts'
import { Cut, tau, type V } from './ink.ts'
import { dart } from './darts.ts'
import { ease, step } from './motion.ts'
import type { Runner } from './runners.ts'
import type { PackPose } from './second-fight.ts'
import { breath } from './stun.ts'
import { lookStock } from './press.ts'

export const keeperLengths = { listen: 1.4, sniff: 2, guardHatch: 2.5 }
const sockets = {
  'animal.velociraptor': [0.16, 0.15, 0.19],
  'animal.dilophosaurus': [0.16, 0.165, 0.19],
  'animal.apex': [1, 3.88, 0.54],
  'animal.triceratops': [0.88, 0.5, 0.14],
  'animal.stegosaurus': [0.81, 0.48, -0.13],
  'animal.diplodocus': [1.41, 0.75, -0.14],
} satisfies Record<string, V>
type Carrier = keyof typeof sockets

// Install on first impact, before pose and far material selection. Keep
// the unhit rigs (and in particular their batched silhouettes) untouched.
export function flankDarts(a: AssetInstance, name: Carrier, count: number, side: -1 | 1) {
  const trunk = (a.root.getObjectByName('skull') ?? a.root.getObjectByName('neck'))!.parent!
  let quiver = trunk.getObjectByName('darts') as InstancedMesh | undefined
  if (count <= 0) {
    delete a.root.userData.dartSide
    if (quiver) {
      quiver.removeFromParent()
      quiver.geometry.dispose()
      quiver.dispose()
    }
    return
  }
  a.root.userData.dartSide = side
  if (!quiver) {
    const cut = new Cut(lookStock('breach'))
    dart(cut)
    quiver = new InstancedMesh(cut.finish(false).geometry, cut.press.stock, 3)
    quiver.name = 'darts'
    trunk.add(quiver)
  }
  const [x, y, z] = sockets[name]
  const shaft = new Object3D()
  quiver.count = Math.min(Math.floor(count), 3)
  for (let i = 0; i < quiver.count; i++) {
    shaft.rotation.set(-0.94 + 0.11 * i, side * (2.34 - 0.34 * i), 0, 'YXZ')
    shaft.scale.setScalar(name === 'animal.dilophosaurus' ? 1.31 : 2.28)
    shaft.position.set(side * x, y, z + [0, -0.34, 0.33][i]!)
    shaft.translateZ(name === 'animal.dilophosaurus' ? 0.113 : 0.215)
    shaft.updateMatrix()
    quiver.setMatrixAt(i, shaft.matrix)
  }
  quiver.instanceMatrix.needsUpdate = true
  quiver.boundingBox = quiver.boundingSphere = null
}

// Six strides. The final two shorten as the legs stop taking weight.
// Integrate the same linear speed ramp for the actor and gait phase.
function runningTime(t: number) {
  const fade = Math.min(1, Math.max(0, t - 2.5))
  return Math.max(0, Math.min(2.5, t)) + fade * (1 - 0.5 * fade)
}
export function dartAdvance(name: 'animal.velociraptor' | 'animal.dilophosaurus', t: number) {
  return runningTime(t) * (name === 'animal.velociraptor' ? 7 : 6)
}

export function drugged(d: Runner, seconds: number, asleep: boolean, side: number): PackPose {
  const t = asleep ? 4 : Math.min(4, Math.max(0, seconds)),
    u = 2 * runningTime(t)
  const stride = 1 - ease(t - 2.5),
    sway = Math.sin(tau * u)
  const heave = asleep ? breath(seconds) : 0
  const stagger = ease((t - 1.7) / 1.6) * (1 - ease((t - 3.26) / 0.62))
  const fold = ease((t - 3.15) / 0.78),
    curl = ease((t - 3.51) / 0.49)
  const lurch = Math.sin(tau * (t - 2.16)) * stagger
  const pitch = 0.07 + 0.27 * stagger + 0.43 * fold - 0.16 * heave
  return {
    roll: side * 0.25 * curl,
    centre: [
      0.17 * lurch,
      d.hip + 0.044 * stride * Math.cos(2 * tau * u) - 0.19 * stagger - 0.49 * fold + 0.127 * heave,
      0,
    ],
    chest: [pitch, 0.13 * stride * sway + side * 0.46 * curl, 0.32 * lurch],
    skull: [
      0.02 + 0.29 * stagger + 0.12 * fold,
      0.24 * lurch + side * 0.49 * curl,
      -0.52 * stagger - side * 0.31 * curl,
    ],
    tail: [-pitch - 0.19 * fold, 0.26 * stride * sway + side * 0.59 * curl, 0.22 * lurch],
    gap: (0.165 + 0.43 * stagger) * (1 - fold),
    spread: 0.43 * stride + 0.83 * stagger,
    beat: sway * 0.25 * stride,
    foot(s) {
      const f = step(u + (s > 0 ? 0.5 : 0), 0.31)
      return {
        reach: (d.sickle ? 0.52 : 0.23) * f.forward * stride + 0.28 * fold,
        lift: 0.282 * f.lift * stride,
        pitch: 0.58 * f.lift * stride - 0.33 * fold,
        out: 0.065 * fold,
      }
    },
  }
}

export function keeperPose(d: Runner, clip: keyof typeof keeperLengths, t: number): PackPose {
  const wave = Math.sin((tau * t) / keeperLengths[clip])
  const nose = clip === 'sniff',
    low = clip === 'guardHatch'
  const cock = clip === 'listen' ? ease(t / 0.37) : 0
  const pitch = nose ? 0.82 + 0.068 * Math.sin(tau * 2 * t) : low ? -0.13 + 0.04 * wave : -0.11 - 0.51 * cock
  return {
    centre: [0, d.hip - (low ? 0.47 : nose ? 0.16 : 0) + 0.042 * wave, 0],
    chest: [pitch, nose ? 0.34 * wave : 0, 0.036 * wave],
    level: true,
    skull: [nose ? 0.42 : low ? 0.36 : -0.12, nose ? 0.81 * wave : low ? 0.08 * wave : 0.31 * cock, -0.36 * cock],
    gap: 0.04 + 0.26 * cock * (1 - ease((t - 0.46) / 0.29)),
    tail: [-pitch + (nose ? 0.6 : 0), low ? 1.37 : nose ? -0.67 * wave : 0.2, 0.07 * wave],
    spread: 0.05 + 0.09 * cock,
    beat: 0,
    foot: (s) => ({ reach: s * 0.13 + (low ? 0.23 : 0), lift: 0, pitch: 0 }),
  }
}
