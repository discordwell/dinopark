/** On one of his own under a saddle, round the loop he drew (R444): it stands ready by the loop's beginning (herds.ts `saddles`), goes at a walk, and he gets off where he likes. */
import { Quaternion, Vector3 } from 'three'
import type { Stand } from '../../core/geom/drawnWorld.ts'
import { COMFORT } from '../../core/view/comfort.ts'
import type { Herds } from './herds.ts'
import type { Carries, Spot } from './perch.ts'

/** Metres from its body's length within which he gets on, and how far beside it he stands when he has got off. */
const ON = 4, BESIDE = 2.4
/** Metres of a step of its, how far his eyes rise and sway with one, and how fast his look follows its turning, shares a second. */
const STEP = 2.2, SWAY = { up: 0.055, side: 0.05 }, FOLLOWS = 3

export interface SaddleHost {
  saddle(): Pick<Herds, 'mount' | 'mounts'> | undefined
  /** The nearest place to this one where he has room to stand. */
  beside(x: number, z: number): Spot | null
}
export function saddleAt(host: SaddleHost, s: Stand): (() => Carries) | null {
  const m = host.saddle()?.mount()
  if (!m) return null
  // How far he is from its body, from its nose to its tail.
  const f = m.root.rotation.y, dx = s.x - m.root.position.x, dz = s.z - m.root.position.z, along = Math.max(-m.long / 2, Math.min(m.long / 2, dx * Math.sin(f) + dz * Math.cos(f)))
  if (Math.hypot(dx - Math.sin(f) * along, dz - Math.cos(f) * along) > ON) return null
  return () => {
    const turns = m.root.quaternion.clone(), side = new Vector3()
    let clock = 0, stepped = Math.floor(m.went / STEP)
    return {
      at: { x: m.root.position.x, z: m.root.position.z }, half: 24, waits: 1, ahead: { yaw: 0, pitch: -0.08 }, up: 1.3, down: -1.2, anywhere: true,
      now() { const is = host.saddle()?.mount(); return is ? (is.ends ? 'over' : 'open') : null },
      sits() { host.saddle()?.mounts(true) },
      slow: () => 1,
      eyes(_yaw, _pitch, seconds, eye: Vector3, turn: Quaternion) {
        const is = host.saddle()?.mount() ?? m, { root, eyes, went } = is
        clock += seconds
        turns.slerp(root.quaternion, 1 - Math.exp(-FOLLOWS * seconds))
        turn.copy(turns)
        const by = (went / STEP) * Math.PI * 2, k = COMFORT.shake
        eye.set(0, eyes[0], eyes[1]).multiply(root.scale).applyQuaternion(root.quaternion).add(root.position)
        eye.y += SWAY.up * k * Math.sin(by)
        eye.addScaledVector(side.set(1, 0, 0).applyQuaternion(root.quaternion), SWAY.side * k * Math.sin(by / 2))
        return 0
      },
      hears(sound) {
        const n = Math.floor((host.saddle()?.mount()?.went ?? 0) / STEP)
        if (n !== stepped) { stepped = n; sound('step.walk', 0.4) }
      },
      off() {
        const p = (host.saddle()?.mount() ?? m).root, right = side.set(-1, 0, 0).applyQuaternion(p.quaternion)
        return host.beside(p.position.x + right.x * BESIDE, p.position.z + right.z * BESIDE)
      },
      out() { host.saddle()?.mounts(false) },
    }
  }
}
