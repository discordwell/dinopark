import { Vector3 } from 'three'
import type { Grip } from './grip.ts'
import { createNearHand } from './nearHand.ts'

/** His left hand at the loading (grip.ts), 2026-12-27: thumb and forefinger lie across the round under its rim, ball against ball. Found by a search over the joints for skin on brass, and looked at. */
export const own: Grip = {
  createHand: createNearHand,
  keeps: { index: [0.05, 0.5, 0.72, 0.4], middle: [0, 0.78, 0.98, 0.7], ring: [-0.02, 0.84, 1.02, 0.7], little: [-0.05, 0.9, 1.05, 0.7], thumb: [0.55, 1.05, 0.2, 0.15], roll: -0.953 },
  hold: { index: [-0.048, 0.876, 0.956, 0.052], middle: [0, 1.601, 0.935, 0.368], ring: [-0.02, 1.641, 0.935, 0.368], little: [-0.05, 1.681, 0.935, 0.368], thumb: [0.953, 1.291, 0.241, -0.146], roll: -1.589 },
  press: { index: [-0.047, 0.817, 0.954, 0.101], middle: [0, 1.61, 0.946, 0.367], ring: [-0.02, 1.65, 0.946, 0.367], little: [-0.05, 1.69, 0.946, 0.367], thumb: [0.624, 1.201, 0.167, -0.077], roll: 0.134 },
  rim: new Vector3(-0.0329, 0.1, 0.0681),
  point: new Vector3(0.8554, -0.2688, 0.4428),
  ball: new Vector3(-0.0313, 0.0972, 0.0681),
  pushes: new Vector3(0.7764, -0.2859, 0.5616),
  spare: { x: -0.0022, at: [[0.0332, 0.0371], [0.0589, 0.0454], [0.0778, 0.0218], [0.0646, 0.0319], [0.0425, 0.0495], [0.0905, 0.0335]] },
  comes: -0.172,
  comesToPress: -0.143,
}
