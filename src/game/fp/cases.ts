/**
 * The owner, 2026-12-27: the rounds did not go into the revolver right. The fired cases struck out of the cylinder: each falls from the chamber it stood in, past his eyes, rings on the ground,
 * springs up once and again, and lies there (`OwnHands.cases`, src/core/view/ownHands.ts). They are in the world and not on his eye: he can turn away as they fall, and walk back to them.
 */
import { Euler, Matrix4, type Object3D, Quaternion, Vector3 } from 'three'
import type { OwnHandsView } from '../../contract/ownHands.ts'
import type { Press } from '../../assets/looks/brochure/ink.ts'
import { createPieces, cutCase } from '../../assets/looks/brochure/ownhands/rounds.ts'
import { LOOK_IN, REVOLVER } from '../../core/data/ownHands.ts'

type Lot = NonNullable<OwnHandsView['cases']>[number]

const G = 9.81
/** Lying, half as thick as it is drawn; its springs, seconds each; how far before him and to his left the middle of them comes to lie, and how far about it, metres. */
const LIES = { half: 0.0072, springs: [0.24, 0.11], ahead: 0.4, left: 0.1, within: [0.05, 0.34] } as const
/** From where a case falls when nobody saw it struck (a night come back to): over where it lies. */
const HANDS = 1.3

/** A number in [0, 1), the same for the same case. */
function unit(id: number, k: number, salt: number): number {
  let h = Math.imul(id ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(k * 31 + salt * 0x27d4eb2f, 0xc2b2ae35)
  h = Math.imul(h ^ (h >>> 16), 0x7feb352d)
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296
}

/** Case `k` of a lot, `t` seconds after it was let go of at `from` (the world's). */
export function caseAt(lot: Pick<Lot, 'id' | 'at' | 'yaw'>, k: number, from: Matrix4 | null, t: number, into = new Matrix4()): Matrix4 {
  const about = 2 * Math.PI * unit(lot.id, k, 1), far = LIES.within[0] + (LIES.within[1] - LIES.within[0]) * Math.sqrt(unit(lot.id, k, 2)), [s, c] = [Math.sin(lot.yaw), Math.cos(lot.yaw)]
  const floor = lot.at.y + LIES.half, end = new Vector3(lot.at.x - s * LIES.ahead - c * LIES.left + Math.sin(about) * far, floor, lot.at.z - c * LIES.ahead + s * LIES.left + Math.cos(about) * far)
  const start = new Vector3(end.x, floor + HANDS, end.z), turn = new Quaternion()
  from?.decompose(start, turn, new Vector3())
  const down = Math.sqrt((2 * Math.max(0.05, start.y - floor)) / G), all = down + LIES.springs[0] + LIES.springs[1], k_ = Math.min(1, t / all)
  // Out from under the gun slowly, and on where it struck the ground.
  const on = k_ * k_ * (3 - 2 * k_), at = new Vector3(start.x + (end.x - start.x) * on, floor, start.z + (end.z - start.z) * on)
  if (t < down) at.y = start.y - (Math.max(0.05, start.y - floor) * t * t) / (down * down)
  else {
    let left = t - down
    for (const spring of LIES.springs) {
      if (left < spring) { at.y = floor + (G / 2) * left * (spring - left); break }
      left -= spring
    }
  }
  // Rim first as the star let it go, then over and over, and flat.
  const spin = new Quaternion().setFromEuler(new Euler((5 + 6 * unit(lot.id, k, 3)) * t * (k % 2 ? 1 : -1), (unit(lot.id, k, 4) - 0.5) * 9 * t, 3 * t))
  const lies = new Quaternion().setFromEuler(new Euler(0, 2 * Math.PI * unit(lot.id, k, 5), 2 * Math.PI * unit(lot.id, k, 6), 'YXZ'))
  const flat = Math.max(0, Math.min(1, (t - down) / (all - down)))
  return into.compose(at, turn.multiply(spin).slerp(lies, flat * flat * (3 - 2 * flat)), new Vector3(0.95, 0.95, 0.95))
}

export interface FallenCases {
  readonly mesh: Object3D
  /** `star`: where the cylinder's six are now, the world's, for those let go of this moment. */
  frame(lots: readonly Lot[], star: (k: number) => Matrix4, seconds: number): void
  dispose(): void
}

export function createFallenCases(press: Press): FallenCases {
  const pieces = createPieces(press, LOOK_IN.lots * REVOLVER.chambers, cutCase), falls = new Map<number, { t: number; readonly from: ReadonlyMap<number, Matrix4> }>()
  pieces.mesh.name = 'fallen cases'
  let drawn = ''
  return {
    mesh: pieces.mesh,
    frame(lots, star, seconds) {
      for (const id of falls.keys()) if (!lots.some((l) => l.id === id)) falls.delete(id)
      let moves = false
      for (const lot of lots) {
        const f = falls.get(lot.id)
        // A lot older than a moment as it is first seen has lain there.
        if (f === undefined) falls.set(lot.id, { t: lot.seconds, from: lot.seconds < 0.1 ? new Map(lot.from.map((k) => [k, star(k).clone()])) : new Map() })
        // By the frames' own clock, which the ticks' never leaves far behind.
        else f.t = Math.abs(f.t + seconds - lot.seconds) > 0.1 ? lot.seconds : f.t + seconds
        moves ||= falls.get(lot.id)!.t < 1.5
      }
      const now = lots.map((l) => l.id).join()
      if (!moves && now === drawn) return
      drawn = moves ? '' : now
      pieces.put(lots.flatMap((lot) => { const f = falls.get(lot.id)!; return lot.from.map((k) => caseAt(lot, k, f.from.get(k) ?? null, f.t)) }))
    },
    dispose() { pieces.mesh.removeFromParent(); pieces.mesh.geometry.dispose() },
  }
}
